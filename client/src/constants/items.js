import {
  Backpack,
  BookOpen,
  CreditCard,
  Glasses,
  KeyRound,
  Laptop,
  Package,
  Shirt,
} from 'lucide-react';

/**
 * These values mirror server/src/constants/item.js. They are kept as plain
 * data (plus icon references for the UI) so the client has no server runtime
 * dependency.
 */
export const CATEGORY_OPTIONS = Object.freeze([
  { value: 'Electronics', icon: Laptop, tone: 'blue' },
  { value: 'ID & Cards', icon: CreditCard, tone: 'violet' },
  { value: 'Books', icon: BookOpen, tone: 'amber' },
  { value: 'Bags', icon: Backpack, tone: 'green' },
  { value: 'Keys', icon: KeyRound, tone: 'orange' },
  { value: 'Clothing', icon: Shirt, tone: 'rose' },
  { value: 'Accessories', icon: Glasses, tone: 'teal' },
  { value: 'Other', icon: Package, tone: 'slate' },
]);

export const CATEGORY_META = Object.freeze(
  Object.fromEntries(CATEGORY_OPTIONS.map((option) => [option.value, option])),
);

export const FALLBACK_CATEGORY = Object.freeze({
  value: 'Other',
  icon: Package,
  tone: 'slate',
});

export function getCategoryMeta(category) {
  return CATEGORY_META[category] ?? FALLBACK_CATEGORY;
}

export const TYPE_OPTIONS = Object.freeze([
  { value: 'lost', label: 'Lost', helper: 'I lost something' },
  { value: 'found', label: 'Found', helper: 'I found something' },
]);

export const STATUS_OPTIONS = Object.freeze([
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
]);

export const SORT_OPTIONS = Object.freeze([
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title A–Z' },
]);

export const DEFAULT_FILTERS = Object.freeze({
  type: '',
  category: '',
  status: '',
  sort: 'newest',
  q: '',
  page: 1,
});

export const PAGE_SIZE = 9;
