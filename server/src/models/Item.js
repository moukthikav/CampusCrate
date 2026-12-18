import mongoose from 'mongoose';

import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from '../constants/item.js';

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [80, 'Title cannot exceed 80 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [600, 'Description cannot exceed 600 characters'],
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: { values: ITEM_TYPES, message: 'Type must be either lost or found' },
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: ITEM_CATEGORIES, message: 'Unknown category' },
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [80, 'Location cannot exceed 80 characters'],
    },
    occurredAt: {
      type: Date,
      required: [true, 'Occurred date is required'],
    },
    contactName: {
      type: String,
      required: [true, 'Contact name is required'],
      trim: true,
      minlength: [2, 'Contact name must be at least 2 characters'],
      maxlength: [60, 'Contact name cannot exceed 60 characters'],
    },
    contactEmail: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Contact email cannot exceed 254 characters'],
    },
    status: {
      type: String,
      enum: { values: ITEM_STATUSES, message: 'Status must be open or resolved' },
      default: 'open',
      index: true,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform(_document, result) {
        delete result._id;
        return result;
      },
    },
  },
);

// Human-friendly reference shown on cards and in the detail view.
itemSchema.virtual('ref').get(function buildReference() {
  return `CC-${this._id.toString().slice(-6).toUpperCase()}`;
});

// Supports the board's most common filter + sort combination.
itemSchema.index({ status: 1, type: 1, category: 1, createdAt: -1 });

const Item = mongoose.model('Item', itemSchema);

export default Item;
