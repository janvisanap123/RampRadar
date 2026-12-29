import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  calculateRoute,
  listNavigationLocations,
  listNavigationObstacles,
  routeRequestSchema,
} from './navigation.controller.js';

const router = Router();
router.use(requireAuth);

router.post('/route', validate(routeRequestSchema), asyncHandler(calculateRoute));
router.get('/locations/:collegeId', asyncHandler(listNavigationLocations));
router.get('/obstacles/:collegeId', asyncHandler(listNavigationObstacles));

export default router;
