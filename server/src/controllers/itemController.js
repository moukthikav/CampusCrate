import Item from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';

const SORT_MAP = Object.freeze({
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  title: { title: 1, _id: 1 },
});

const EDITABLE_FIELDS = [
  'title',
  'description',
  'type',
  'category',
  'location',
  'occurredAt',
  'contactName',
  'contactEmail',
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function itemNotFound() {
  return new ApiError(404, 'ITEM_NOT_FOUND', 'That item could not be found. It may have been removed.');
}

/**
 * GET /api/items
 * Supports filtering (type, category, status), keyword search, sorting and pagination.
 */
export async function listItems(req, res) {
  const { type, category, status, q, sort, page, limit } = req.validated.query;

  const filter = {};
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (status) filter.status = status;

  const search = q.trim();
  if (search) {
    // Escape user input before building the regular expression so characters
    // like "." or "(" are treated as literal text, not regex syntax.
    const pattern = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { location: pattern }];
  }

  const skip = (page - 1) * limit;

  const [documents, total] = await Promise.all([
    Item.find(filter).sort(SORT_MAP[sort]).skip(skip).limit(limit),
    Item.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  res.json({
    data: documents.map((document) => document.toJSON()),
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  });
}

/**
 * GET /api/items/stats
 * Board-wide counters for the dashboard. These are never affected by filters.
 */
export async function getItemStats(_req, res) {
  const [total, openLost, openFound, resolved] = await Promise.all([
    Item.countDocuments(),
    Item.countDocuments({ status: 'open', type: 'lost' }),
    Item.countDocuments({ status: 'open', type: 'found' }),
    Item.countDocuments({ status: 'resolved' }),
  ]);

  res.json({
    data: {
      total,
      open: openLost + openFound,
      openLost,
      openFound,
      resolved,
    },
  });
}

/**
 * GET /api/items/:id
 */
export async function getItem(req, res) {
  const item = await Item.findById(req.validated.params.id);

  if (!item) throw itemNotFound();

  res.json({ data: item.toJSON() });
}

/**
 * POST /api/items
 */
export async function createItem(req, res) {
  const item = await Item.create(req.validated.body);

  res.status(201).location(`/api/items/${item.id}`).json({ data: item.toJSON() });
}

/**
 * PATCH /api/items/:id
 * Supports partial updates, including reopening or resolving an item.
 */
export async function updateItem(req, res) {
  const item = await Item.findById(req.validated.params.id);

  if (!item) throw itemNotFound();

  const updates = req.validated.body;
  const previousStatus = item.status;

  for (const field of EDITABLE_FIELDS) {
    if (Object.hasOwn(updates, field)) {
      item[field] = updates[field];
    }
  }

  if (Object.hasOwn(updates, 'status')) {
    item.status = updates.status;

    if (updates.status !== previousStatus) {
      item.resolvedAt = updates.status === 'resolved' ? new Date() : null;
    }
  }

  await item.save();

  res.json({ data: item.toJSON() });
}

/**
 * DELETE /api/items/:id
 */
export async function deleteItem(req, res) {
  const item = await Item.findByIdAndDelete(req.validated.params.id);

  if (!item) throw itemNotFound();

  res.status(204).send();
}
