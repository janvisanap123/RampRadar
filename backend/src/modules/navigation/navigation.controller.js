import { z } from 'zod';
import { CampusLocation } from '../../models/index.js';
import { resolveCollegeScope } from '../../middleware/auth.middleware.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { findCampusRoute, getActiveObstacles } from './navigation.service.js';

export const routeRequestSchema = z.object({
  collegeId: z.string().optional(),
  startLocationId: z.string().min(1),
  endLocationId: z.string().min(1),
  wheelchairAccessible: z.boolean().optional().default(true),
  requireRampOrElevator: z.boolean().optional().default(false),
});

export async function calculateRoute(req, res) {
  const collegeId = resolveCollegeScope(req.user, req.body.collegeId);
  const result = await findCampusRoute({
    collegeId,
    startLocationId: req.body.startLocationId,
    endLocationId: req.body.endLocationId,
    wheelchairAccessible: req.body.wheelchairAccessible,
    requireRampOrElevator: req.body.requireRampOrElevator,
  });

  return sendSuccess(res, {
    message: result.primaryRoute.routeFound
      ? 'Accessible route calculated.'
      : 'No verified accessible route found.',
    data: result,
  });
}

export async function listNavigationLocations(req, res) {
  const collegeId = resolveCollegeScope(req.user, req.params.collegeId);
  const locations = await CampusLocation.find({ collegeId })
    .populate('buildingId', 'name code')
    .sort({ name: 1 })
    .lean();

  return sendSuccess(res, { message: 'Campus locations retrieved.', data: locations });
}

export async function listNavigationObstacles(req, res) {
  const collegeId = resolveCollegeScope(req.user, req.params.collegeId);
  const data = await getActiveObstacles(collegeId);
  return sendSuccess(res, { message: 'Active campus obstacles retrieved.', data });
}
