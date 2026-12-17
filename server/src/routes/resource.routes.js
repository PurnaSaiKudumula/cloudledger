import { Router } from 'express';

import {
  createResource,
  deleteResource,
  getResource,
  getSummary,
  listResources,
  updateResource,
} from '../controllers/resource.controller.js';
import { validateCreate, validateUpdate } from '../middlewares/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/summary', asyncHandler(getSummary));
router.get('/', asyncHandler(listResources));
router.get('/:id', asyncHandler(getResource));
router.post('/', validateCreate, asyncHandler(createResource));
router.put('/:id', validateUpdate, asyncHandler(updateResource));
router.delete('/:id', asyncHandler(deleteResource));

export default router;
