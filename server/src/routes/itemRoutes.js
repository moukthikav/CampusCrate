import { Router } from 'express';

import {
  createItem,
  deleteItem,
  getItem,
  getItemStats,
  listItems,
  updateItem,
} from '../controllers/itemController.js';
import { validate } from '../middleware/validate.js';
import {
  createItemSchema,
  itemIdParamsSchema,
  listItemsQuerySchema,
  updateItemSchema,
} from '../validators/itemSchemas.js';

const router = Router();

// Static paths must be registered before "/:id" so "stats" is not treated as an id.
router.get('/stats', getItemStats);

router
  .route('/')
  .get(validate({ query: listItemsQuerySchema }), listItems)
  .post(validate({ body: createItemSchema }), createItem);

router
  .route('/:id')
  .get(validate({ params: itemIdParamsSchema }), getItem)
  .patch(validate({ params: itemIdParamsSchema, body: updateItemSchema }), updateItem)
  .delete(validate({ params: itemIdParamsSchema }), deleteItem);

export default router;
