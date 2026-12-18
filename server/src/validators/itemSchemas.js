import { z } from 'zod';

import {
  DEFAULT_PAGE_SIZE,
  ITEM_CATEGORIES,
  ITEM_SORTS,
  ITEM_STATUSES,
  ITEM_TYPES,
  MAX_PAGE_SIZE,
} from '../constants/item.js';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_OCCURRED_DATE = Date.UTC(2000, 0, 1);

function endOfTodayUtc() {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999);
}

function parseOccurredDate(value, context) {
  let date;

  if (typeof value === 'string' && DATE_ONLY_PATTERN.test(value)) {
    date = new Date(`${value}T00:00:00.000Z`);
    // Reject impossible calendar dates that JavaScript would silently roll over
    // (for example, 2026-02-31 becoming 2026-03-03).
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      context.addIssue({ code: 'custom', message: 'Occurred date must be a valid calendar date' });
      return z.NEVER;
    }
  } else {
    date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      context.addIssue({ code: 'custom', message: 'Occurred date must be a valid date' });
      return z.NEVER;
    }
  }

  if (date.getTime() < MIN_OCCURRED_DATE) {
    context.addIssue({ code: 'custom', message: 'Occurred date cannot be before 2000-01-01' });
    return z.NEVER;
  }

  if (date.getTime() > endOfTodayUtc()) {
    context.addIssue({ code: 'custom', message: 'Occurred date cannot be in the future' });
    return z.NEVER;
  }

  return date;
}

const occurredAtSchema = z
  .union([z.string().trim().min(1, 'Occurred date is required'), z.date()], {
    error: 'Occurred date is required',
  })
  .transform(parseOccurredDate);

const titleSchema = z
  .string({ error: 'Title is required' })
  .trim()
  .min(3, 'Title must be at least 3 characters')
  .max(80, 'Title cannot exceed 80 characters');

const descriptionSchema = z
  .string({ error: 'Description is required' })
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(600, 'Description cannot exceed 600 characters');

const typeSchema = z.enum(ITEM_TYPES, { error: 'Type must be either lost or found' });

const categorySchema = z.enum(ITEM_CATEGORIES, {
  error: `Category must be one of: ${ITEM_CATEGORIES.join(', ')}`,
});

const locationSchema = z
  .string({ error: 'Location is required' })
  .trim()
  .min(2, 'Location must be at least 2 characters')
  .max(80, 'Location cannot exceed 80 characters');

const contactNameSchema = z
  .string({ error: 'Contact name is required' })
  .trim()
  .min(2, 'Contact name must be at least 2 characters')
  .max(60, 'Contact name cannot exceed 60 characters');

const contactEmailSchema = z
  .string({ error: 'Contact email is required' })
  .trim()
  .toLowerCase()
  .max(254, 'Contact email cannot exceed 254 characters')
  .regex(EMAIL_PATTERN, 'Enter a valid email address');

const statusSchema = z.enum(ITEM_STATUSES, { error: 'Status must be open or resolved' });

export const createItemSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema,
  type: typeSchema,
  category: categorySchema,
  location: locationSchema,
  occurredAt: occurredAtSchema,
  contactName: contactNameSchema,
  contactEmail: contactEmailSchema,
});

export const updateItemSchema = z
  .strictObject({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    type: typeSchema.optional(),
    category: categorySchema.optional(),
    location: locationSchema.optional(),
    occurredAt: occurredAtSchema.optional(),
    contactName: contactNameSchema.optional(),
    contactEmail: contactEmailSchema.optional(),
    status: statusSchema.optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'Provide at least one field to update',
  });

export const itemIdParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Item id must be a 24-character hex string'),
});

function optionalEnum(values, message) {
  return z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(values, { error: message }).optional(),
  );
}

function optionalWholeNumber({ fallback, min, max, label }) {
  return z.preprocess(
    (value) => {
      if (value === undefined || value === '') return undefined;
      if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
      return value;
    },
    z
      .number({ error: `${label} must be a whole number` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} cannot be greater than ${max}`)
      .default(fallback),
  );
}

export const listItemsQuerySchema = z.strictObject({
  type: optionalEnum(ITEM_TYPES, 'Type must be either lost or found'),
  category: optionalEnum(ITEM_CATEGORIES, 'Unknown category'),
  status: optionalEnum(ITEM_STATUSES, 'Status must be open or resolved'),
  q: z.string().trim().max(60, 'Search text cannot exceed 60 characters').optional().default(''),
  sort: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.enum(ITEM_SORTS, { error: 'Sort must be newest, oldest, or title' }).optional().default('newest'),
  ),
  page: optionalWholeNumber({ fallback: 1, min: 1, max: 100000, label: 'Page' }),
  limit: optionalWholeNumber({
    fallback: DEFAULT_PAGE_SIZE,
    min: 1,
    max: MAX_PAGE_SIZE,
    label: 'Limit',
  }),
});
