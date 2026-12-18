import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import Item from '../src/models/Item.js';

let mongoServer;

function dateOnlyUtc(daysFromToday = 0) {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysFromToday));
  return date.toISOString().slice(0, 10);
}

function validPayload(overrides = {}) {
  return {
    title: 'Blue water bottle with a black lid',
    description: 'Left it on the second-floor table near the window in the central library.',
    type: 'lost',
    category: 'Other',
    location: 'Central Library',
    occurredAt: dateOnlyUtc(-1),
    contactName: 'Test Student',
    contactEmail: 'student@example.edu',
    ...overrides,
  };
}

async function insertItem(overrides = {}) {
  const { createdAt, ...payload } = validPayload(overrides);
  return Item.create({
    ...payload,
    occurredAt: new Date(`${payload.occurredAt}T00:00:00.000Z`),
    ...(createdAt ? { createdAt } : {}),
  });
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri('campuscrate_test'));
});

afterEach(async () => {
  await Item.deleteMany({});
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) await mongoServer.stop();
});

describe('Health and routing', () => {
  it('reports API and database health', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'campuscrate-api',
      database: 'connected',
    });
    expect(Date.parse(response.body.timestamp)).not.toBeNaN();
  });

  it('returns a structured 404 for unknown API routes', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      code: 'ROUTE_NOT_FOUND',
    });
  });

  it('returns INVALID_JSON for malformed JSON bodies', async () => {
    const response = await request(app)
      .post('/api/items')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken"');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects requests from origins that are not allow-listed', async () => {
    const response = await request(app).get('/api/items').set('Origin', 'https://evil.example');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('CORS_NOT_ALLOWED');
  });

  it('allows configured client origins', async () => {
    const response = await request(app).get('/api/items').set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});

describe('POST /api/items', () => {
  it('creates an item, normalizes fields, and returns a Location header', async () => {
    const response = await request(app)
      .post('/api/items')
      .send(
        validPayload({
          title: '  Graphing calculator  ',
          contactEmail: '  Student@Example.EDU ',
          contactName: '  Test Student  ',
        }),
      );

    expect(response.status).toBe(201);
    expect(response.headers.location).toBe(`/api/items/${response.body.data.id}`);
    expect(response.body.data).toMatchObject({
      title: 'Graphing calculator',
      type: 'lost',
      category: 'Other',
      status: 'open',
      resolvedAt: null,
      contactEmail: 'student@example.edu',
      contactName: 'Test Student',
    });
    expect(response.body.data.id).toMatch(/^[a-f\d]{24}$/);
    expect(response.body.data.ref).toMatch(/^CC-[A-F0-9]{6}$/);
    expect(response.body.data).not.toHaveProperty('__v');
    expect(response.body.data).not.toHaveProperty('_id');

    const stored = await Item.findById(response.body.data.id);
    expect(stored).not.toBeNull();
    expect(stored.occurredAt.toISOString()).toBe(`${dateOnlyUtc(-1)}T00:00:00.000Z`);
  });

  it('returns field-level validation errors when required fields are missing', async () => {
    const response = await request(app).post('/api/items').send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    const paths = response.body.error.details.map((detail) => detail.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        'title',
        'description',
        'type',
        'category',
        'location',
        'occurredAt',
        'contactName',
        'contactEmail',
      ]),
    );
  });

  it.each([
    ['short title', { title: 'ab' }, 'title'],
    ['invalid email', { contactEmail: 'not-an-email' }, 'contactEmail'],
    ['unknown category', { category: 'Vehicles' }, 'category'],
    ['invalid type', { type: 'borrowed' }, 'type'],
    ['future occurred date', { occurredAt: dateOnlyUtc(1) }, 'occurredAt'],
    ['impossible calendar date', { occurredAt: '2026-02-31' }, 'occurredAt'],
    ['too old occurred date', { occurredAt: '1999-12-31' }, 'occurredAt'],
  ])('rejects %s', async (_label, override, expectedPath) => {
    const response = await request(app).post('/api/items').send(validPayload(override));

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: expectedPath })]),
    );
  });

  it('rejects unknown fields instead of silently storing them', async () => {
    const response = await request(app)
      .post('/api/items')
      .send(validPayload({ status: 'resolved', owner: 'someone-else' }));

    expect(response.status).toBe(422);
    expect(response.body.error.details[0].message).toMatch(/unrecognized key/i);
  });

  it('rejects oversized JSON payloads', async () => {
    const response = await request(app)
      .post('/api/items')
      .send(validPayload({ description: 'x'.repeat(60_000) }));

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('GET /api/items', () => {
  async function seedBoard() {
    const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000);

    await insertItem({
      title: 'Black laptop charger',
      description: 'A 65W laptop charger left in the reading room.',
      type: 'lost',
      category: 'Electronics',
      location: 'Central Library',
      createdAt: hoursAgo(5),
    });
    await insertItem({
      title: 'Blue lanyard with keys',
      description: 'Found a set of three keys on a blue lanyard.',
      type: 'found',
      category: 'Keys',
      location: 'Parking Lot B',
      createdAt: hoursAgo(4),
    });
    await insertItem({
      title: 'Clean Code textbook',
      description: 'Paperback with sticky notes inside chapters two and three.',
      type: 'lost',
      category: 'Books',
      location: 'Library returns desk',
      createdAt: hoursAgo(3),
    });
    await insertItem({
      title: 'Silver water bottle',
      description: 'Found a steel bottle with a blue cap near the lab.',
      type: 'found',
      category: 'Other',
      location: 'Mechanical Block',
      status: 'resolved',
      resolvedAt: new Date(),
      createdAt: hoursAgo(2),
    });
    await insertItem({
      title: 'Calculators (Casio) 2nd edition',
      description: 'Scientific calculator found on the last bench after the exam.',
      type: 'found',
      category: 'Electronics',
      location: 'Exam Hall 2',
      createdAt: hoursAgo(1),
    });
  }

  it('returns newest items first with pagination metadata', async () => {
    await seedBoard();

    const response = await request(app).get('/api/items');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(5);
    expect(response.body.data.map((item) => item.title)).toEqual([
      'Calculators (Casio) 2nd edition',
      'Silver water bottle',
      'Clean Code textbook',
      'Blue lanyard with keys',
      'Black laptop charger',
    ]);
    expect(response.body.meta).toEqual({
      total: 5,
      page: 1,
      limit: 9,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it('filters by type, category, and status (including combinations)', async () => {
    await seedBoard();

    const found = await request(app).get('/api/items').query({ type: 'found' });
    expect(found.body.data).toHaveLength(3);
    expect(found.body.data.every((item) => item.type === 'found')).toBe(true);

    const electronics = await request(app).get('/api/items').query({ category: 'Electronics' });
    expect(electronics.body.data).toHaveLength(2);

    const resolved = await request(app).get('/api/items').query({ status: 'resolved' });
    expect(resolved.body.data.map((item) => item.title)).toEqual(['Silver water bottle']);

    const openFoundElectronics = await request(app)
      .get('/api/items')
      .query({ type: 'found', category: 'Electronics', status: 'open' });
    expect(openFoundElectronics.body.data.map((item) => item.title)).toEqual([
      'Calculators (Casio) 2nd edition',
    ]);
  });

  it('searches title, description and location case-insensitively', async () => {
    await seedBoard();

    const byTitle = await request(app).get('/api/items').query({ q: 'LANYARD' });
    expect(byTitle.body.data.map((item) => item.title)).toEqual(['Blue lanyard with keys']);

    const byDescription = await request(app).get('/api/items').query({ q: 'sticky notes' });
    expect(byDescription.body.data.map((item) => item.title)).toEqual(['Clean Code textbook']);

    const byLocation = await request(app).get('/api/items').query({ q: 'exam hall' });
    expect(byLocation.body.data.map((item) => item.title)).toEqual(['Calculators (Casio) 2nd edition']);
  });

  it('treats regular-expression characters in search text as literal characters', async () => {
    await seedBoard();

    const response = await request(app).get('/api/items').query({ q: '(Casio)' });

    expect(response.status).toBe(200);
    expect(response.body.data.map((item) => item.title)).toEqual(['Calculators (Casio) 2nd edition']);
  });

  it('supports oldest and title sorting', async () => {
    await seedBoard();

    const oldest = await request(app).get('/api/items').query({ sort: 'oldest' });
    expect(oldest.body.data[0].title).toBe('Black laptop charger');
    expect(oldest.body.data.at(-1).title).toBe('Calculators (Casio) 2nd edition');

    const alphabetical = await request(app).get('/api/items').query({ sort: 'title' });
    expect(alphabetical.body.data.map((item) => item.title)).toEqual([
      'Black laptop charger',
      'Blue lanyard with keys',
      'Calculators (Casio) 2nd edition',
      'Clean Code textbook',
      'Silver water bottle',
    ]);
  });

  it('paginates results with page and limit', async () => {
    await seedBoard();

    const pageOne = await request(app).get('/api/items').query({ page: 1, limit: 2 });
    expect(pageOne.body.data.map((item) => item.title)).toEqual([
      'Calculators (Casio) 2nd edition',
      'Silver water bottle',
    ]);
    expect(pageOne.body.meta).toEqual({
      total: 5,
      page: 1,
      limit: 2,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    const lastPage = await request(app).get('/api/items').query({ page: 3, limit: 2 });
    expect(lastPage.body.data.map((item) => item.title)).toEqual(['Black laptop charger']);
    expect(lastPage.body.meta.hasNextPage).toBe(false);
    expect(lastPage.body.meta.hasPreviousPage).toBe(true);

    const beyondLastPage = await request(app).get('/api/items').query({ page: 9, limit: 2 });
    expect(beyondLastPage.body.data).toEqual([]);
    expect(beyondLastPage.body.meta.totalPages).toBe(3);
    expect(beyondLastPage.body.meta.hasNextPage).toBe(false);
  });

  it.each([
    ['unknown type', { type: 'borrowed' }, 'type'],
    ['unknown status', { status: 'closed' }, 'status'],
    ['unknown sort', { sort: 'popular' }, 'sort'],
    ['non-numeric page', { page: 'abc' }, 'page'],
    ['zero page', { page: 0 }, 'page'],
    ['limit above maximum', { limit: 51 }, 'limit'],
    ['search text longer than 60 chars', { q: 'x'.repeat(61) }, 'q'],
    ['unknown query parameter', { owner: 'me' }, 'body'],
  ])('rejects invalid query parameters: %s', async (_label, query, expectedPath) => {
    const response = await request(app).get('/api/items').query(query);

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: expectedPath })]),
    );
  });
});

describe('GET /api/items/stats', () => {
  it('returns board-wide counters independent of active filters', async () => {
    await insertItem({ type: 'lost', status: 'open' });
    await insertItem({ type: 'lost', status: 'open' });
    await insertItem({ type: 'found', status: 'open' });
    await insertItem({ type: 'found', status: 'resolved', resolvedAt: new Date() });
    await insertItem({ type: 'lost', status: 'resolved', resolvedAt: new Date() });

    const response = await request(app).get('/api/items/stats');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      total: 5,
      open: 3,
      openLost: 2,
      openFound: 1,
      resolved: 2,
    });
  });

  it('returns zeroes on an empty board', async () => {
    const response = await request(app).get('/api/items/stats');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      total: 0,
      open: 0,
      openLost: 0,
      openFound: 0,
      resolved: 0,
    });
  });
});

describe('GET /api/items/:id', () => {
  it('returns a single item', async () => {
    const created = await insertItem({ title: 'Single item lookup' });

    const response = await request(app).get(`/api/items/${created.id}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: created.id,
      title: 'Single item lookup',
      ref: `CC-${created.id.slice(-6).toUpperCase()}`,
    });
  });

  it('returns 400 INVALID_ID for a malformed id', async () => {
    const response = await request(app).get('/api/items/not-a-valid-id');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_ID');
  });

  it('returns 404 ITEM_NOT_FOUND for an id that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const response = await request(app).get(`/api/items/${missingId}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('ITEM_NOT_FOUND');
  });
});

describe('PATCH /api/items/:id', () => {
  it('updates editable fields without changing unrelated ones', async () => {
    const created = await insertItem({ title: 'Original title' });

    const response = await request(app)
      .patch(`/api/items/${created.id}`)
      .send({ title: 'Updated title', location: 'New location' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: created.id,
      title: 'Updated title',
      location: 'New location',
      type: created.type,
      status: 'open',
      resolvedAt: null,
    });
  });

  it('sets resolvedAt when resolved and clears it when reopened', async () => {
    const created = await insertItem();

    const resolved = await request(app)
      .patch(`/api/items/${created.id}`)
      .send({ status: 'resolved' });

    expect(resolved.status).toBe(200);
    expect(resolved.body.data.status).toBe('resolved');
    expect(resolved.body.data.resolvedAt).toEqual(expect.any(String));
    const resolvedAt = resolved.body.data.resolvedAt;

    // Editing other fields must not overwrite the original resolvedAt timestamp.
    const edited = await request(app)
      .patch(`/api/items/${created.id}`)
      .send({ title: 'Still resolved' });
    expect(edited.body.data.resolvedAt).toBe(resolvedAt);

    const reopened = await request(app)
      .patch(`/api/items/${created.id}`)
      .send({ status: 'open' });

    expect(reopened.status).toBe(200);
    expect(reopened.body.data.status).toBe('open');
    expect(reopened.body.data.resolvedAt).toBeNull();
  });

  it('rejects an empty update body', async () => {
    const created = await insertItem();

    const response = await request(app).patch(`/api/items/${created.id}`).send({});

    expect(response.status).toBe(422);
    expect(response.body.error.details[0].message).toMatch(/at least one field/i);
  });

  it('rejects invalid values and unknown fields', async () => {
    const created = await insertItem();

    const badStatus = await request(app)
      .patch(`/api/items/${created.id}`)
      .send({ status: 'archived' });
    expect(badStatus.status).toBe(422);
    expect(badStatus.body.error.details[0].path).toBe('status');

    const readOnlyField = await request(app)
      .patch(`/api/items/${created.id}`)
      .send({ resolvedAt: new Date().toISOString() });
    expect(readOnlyField.status).toBe(422);

    const unchanged = await Item.findById(created.id);
    expect(unchanged.status).toBe('open');
    expect(unchanged.resolvedAt).toBeNull();
  });

  it('returns 404 for a missing item and 400 for a malformed id', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const missing = await request(app).patch(`/api/items/${missingId}`).send({ title: 'Nope' });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('ITEM_NOT_FOUND');

    const malformed = await request(app).patch('/api/items/123').send({ title: 'Nope' });
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('INVALID_ID');
  });
});

describe('DELETE /api/items/:id', () => {
  it('deletes an item and returns 204 with no body', async () => {
    const created = await insertItem();

    const response = await request(app).delete(`/api/items/${created.id}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(await Item.findById(created.id)).toBeNull();

    const secondDelete = await request(app).delete(`/api/items/${created.id}`);
    expect(secondDelete.status).toBe(404);
    expect(secondDelete.body.error.code).toBe('ITEM_NOT_FOUND');
  });

  it('returns 400 for a malformed id', async () => {
    const response = await request(app).delete('/api/items/abc');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_ID');
  });
});

describe('seed data', () => {
  it('builds valid, varied demo records', async () => {
    const { buildSeedItems } = await import('../src/scripts/seedData.js');
    const seedItems = buildSeedItems();

    expect(seedItems).toHaveLength(12);
    expect(new Set(seedItems.map((item) => item.type))).toEqual(new Set(['lost', 'found']));
    expect(seedItems.filter((item) => item.status === 'resolved')).toHaveLength(2);
    expect(seedItems.every((item) => item.occurredAt.getTime() <= Date.now())).toBe(true);

    // Every seeded record should pass the same schema used by the API.
    const { createItemSchema } = await import('../src/validators/itemSchemas.js');
    for (const item of seedItems) {
      const payload = {
        type: item.type,
        title: item.title,
        category: item.category,
        location: item.location,
        occurredAt: item.occurredAt.toISOString().slice(0, 10),
        description: item.description,
        contactName: item.contactName,
        contactEmail: item.contactEmail,
      };
      expect(createItemSchema.safeParse(payload).success).toBe(true);
    }
  });
});
