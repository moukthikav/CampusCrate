/**
 * Domain constants shared by the model, validators, and controllers.
 * The client has a small mirrored copy in client/src/constants/items.js.
 */
export const ITEM_TYPES = Object.freeze(['lost', 'found']);

export const ITEM_CATEGORIES = Object.freeze([
  'Electronics',
  'ID & Cards',
  'Books',
  'Bags',
  'Keys',
  'Clothing',
  'Accessories',
  'Other',
]);

export const ITEM_STATUSES = Object.freeze(['open', 'resolved']);

export const ITEM_SORTS = Object.freeze(['newest', 'oldest', 'title']);

export const DEFAULT_PAGE_SIZE = 9;
export const MAX_PAGE_SIZE = 50;
