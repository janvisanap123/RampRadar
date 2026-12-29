import { CampusLocation, CampusPathway, Report } from '../../models/index.js';
import { ApiError } from '../../utils/apiError.js';

/**
 * Pure Dijkstra shortest-path algorithm over campus graph nodes & pathways.
 * Prioritizes accessibility strictly over shortest distance — NEVER crosses
 * stairs, inaccessible, closed, or blocked pathways when wheelchairAccessible=true.
 */
export function computeAccessibleRoute({
  locations,
  pathways,
  startLocationId,
  endLocationId,
  wheelchairAccessible = true,
  requireRampOrElevator = false,
  minWidthMeters = 0.9,
  avoidPathwayIds = new Set(),
}) {
  const startId = String(startLocationId);
  const endId = String(endLocationId);

  const nodeMap = new Map(locations.map((loc) => [String(loc._id || loc.id), loc]));
  if (!nodeMap.has(startId) || !nodeMap.has(endId)) {
    throw ApiError.badRequest('Start or destination location does not exist on this campus.');
  }
  if (startId === endId) {
    const loc = nodeMap.get(startId);
    return {
      routeFound: true,
      startLocation: loc,
      endLocation: loc,
      totalDistanceMeters: 0,
      estimatedMinutes: 0,
      accessibilitySummary: 'You are already at your destination.',
      coordinates:
        loc.latitude != null && loc.longitude != null
          ? [{ lat: loc.latitude, lng: loc.longitude }]
          : [],
      instructions: [{ step: 1, text: `Start at ${loc.name}.`, distanceMeters: 0 }],
      pathwaysUsed: [],
      knownObstacles: [],
    };
  }

  // Build adjacency list and record blocked/inaccessible edges transparently
  const adjacency = new Map();
  const knownObstacles = [];

  for (const edge of pathways) {
    const edgeId = String(edge._id || edge.id);
    const fromId = String(edge.startLocationId);
    const toId = String(edge.endLocationId);

    if (!nodeMap.has(fromId) || !nodeMap.has(toId)) continue;

    const blockedReason = [];
    if (avoidPathwayIds.has(edgeId)) blockedReason.push('excluded for alternative route');
    if (edge.obstructionStatus === 'blocked') blockedReason.push('blocked by verified obstruction');
    if (edge.accessibilityStatus === 'closed') blockedReason.push('temporarily closed');
    if (wheelchairAccessible) {
      if (edge.pathwayType === 'stairs') blockedReason.push('contains stairs');
      if (edge.accessibilityStatus === 'inaccessible') blockedReason.push('marked inaccessible');
      if (edge.widthMeters < minWidthMeters) blockedReason.push(`narrow pathway (${edge.widthMeters}m)`);
      if (requireRampOrElevator && !edge.hasRamp && !edge.hasElevator && edge.pathwayType !== 'corridor') {
        blockedReason.push('no ramp or elevator on segment');
      }
    }

    if (blockedReason.length > 0) {
      if (!avoidPathwayIds.has(edgeId)) {
        knownObstacles.push({
          pathwayId: edgeId,
          from: nodeMap.get(fromId)?.name || fromId,
          to: nodeMap.get(toId)?.name || toId,
          reasons: blockedReason,
        });
      }
      continue;
    }

    // Weighting prioritizes smooth, clear, accessible surfaces over raw shortest distance
    let penalty = 1;
    if (edge.obstructionStatus === 'partially_blocked') penalty *= 1.8;
    if (edge.accessibilityStatus === 'caution') penalty *= 1.5;
    if (edge.surfaceCondition === 'uneven' || edge.surfaceCondition === 'gravel') penalty *= 1.4;
    if (edge.surfaceCondition === 'under_repair') penalty *= 2.0;
    if (edge.hasRamp || edge.hasElevator) penalty *= 0.92;

    const weight = edge.distanceMeters * penalty;

    if (!adjacency.has(fromId)) adjacency.set(fromId, []);
    adjacency.get(fromId).push({ toId, edge, weight });

    if (edge.bidirectional !== false) {
      if (!adjacency.has(toId)) adjacency.set(toId, []);
      adjacency.get(toId).push({ toId: fromId, edge, weight });
    }
  }

  // Dijkstra's algorithm
  const dist = new Map();
  const prev = new Map();
  const unvisited = new Set(nodeMap.keys());

  for (const id of unvisited) dist.set(id, Infinity);
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let current = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id);
      if (d < best) {
        best = d;
        current = id;
      }
    }
    if (current === null || best === Infinity) break;
    if (current === endId) break;
    unvisited.delete(current);

    for (const neighbor of adjacency.get(current) || []) {
      if (!unvisited.has(neighbor.toId)) continue;
      const alt = best + neighbor.weight;
      if (alt < dist.get(neighbor.toId)) {
        dist.set(neighbor.toId, alt);
        prev.set(neighbor.toId, { fromId: current, edge: neighbor.edge });
      }
    }
  }

  if (!prev.has(endId)) {
    return {
      routeFound: false,
      startLocation: nodeMap.get(startId),
      endLocation: nodeMap.get(endId),
      totalDistanceMeters: null,
      estimatedMinutes: null,
      accessibilitySummary:
        'No verified accessible route could be found between these locations with the selected accessibility profile.',
      coordinates: [],
      instructions: [],
      pathwaysUsed: [],
      knownObstacles,
    };
  }

  // Reconstruct ordered path
  const steps = [];
  let cursor = endId;
  while (cursor !== startId) {
    const hop = prev.get(cursor);
    steps.unshift({ fromId: hop.fromId, toId: cursor, edge: hop.edge });
    cursor = hop.fromId;
  }

  const totalDistanceMeters = Math.round(
    steps.reduce((sum, s) => sum + Number(s.edge.distanceMeters || 0), 0),
  );
  // Conservative average pace: ~60m/min (~1.0m/s) for wheelchair/accessible travel
  const speedMetersPerMin = wheelchairAccessible ? 60 : 75;
  const estimatedMinutes = Math.max(1, Math.ceil(totalDistanceMeters / speedMetersPerMin));

  const coordinates = [];
  const instructions = [];
  const pathwaysUsed = [];

  const startNode = nodeMap.get(startId);
  if (startNode.latitude != null && startNode.longitude != null) {
    coordinates.push({ lat: startNode.latitude, lng: startNode.longitude });
  }

  steps.forEach((step, idx) => {
    const fromNode = nodeMap.get(step.fromId);
    const toNode = nodeMap.get(step.toId);
    const e = step.edge;

    if (toNode.latitude != null && toNode.longitude != null) {
      coordinates.push({ lat: toNode.latitude, lng: toNode.longitude });
    }

    const details = [e.pathwayType.replace('_', ' '), `${e.distanceMeters}m`];
    if (e.hasRamp) details.push('ramp available');
    if (e.hasElevator) details.push('elevator access');
    if (e.accessibilityStatus === 'caution') details.push('caution advised');
    if (e.obstructionStatus === 'partially_blocked') details.push('partially obstructed');

    instructions.push({
      step: idx + 1,
      from: fromNode.name,
      to: toNode.name,
      distanceMeters: e.distanceMeters,
      pathwayType: e.pathwayType,
      text: `From ${fromNode.name}, take the ${details.join(', ')} to ${toNode.name}.`,
    });

    pathwaysUsed.push({
      pathwayId: String(e._id || e.id),
      pathwayType: e.pathwayType,
      surfaceCondition: e.surfaceCondition,
      accessibilityStatus: e.accessibilityStatus,
      obstructionStatus: e.obstructionStatus,
      isVerified: Boolean(e.isVerified),
    });
  });

  const allVerified = pathwaysUsed.every((p) => p.isVerified);
  const accessibilitySummary = allVerified
    ? 'All segments on this route are marked verified for the selected profile.'
    : 'Route avoids known blocked/inaccessible segments, though some pathway segments are not yet marked verified by college management.';

  return {
    routeFound: true,
    startLocation: startNode,
    endLocation: nodeMap.get(endId),
    totalDistanceMeters,
    estimatedMinutes,
    allSegmentsVerified: allVerified,
    accessibilitySummary,
    coordinates,
    instructions,
    pathwaysUsed,
    knownObstacles,
  };
}

export async function findCampusRoute({
  collegeId,
  startLocationId,
  endLocationId,
  wheelchairAccessible = true,
  requireRampOrElevator = false,
}) {
  const [locations, pathways] = await Promise.all([
    CampusLocation.find({ collegeId }).lean(),
    CampusPathway.find({ collegeId }).lean(),
  ]);

  const primary = computeAccessibleRoute({
    locations,
    pathways,
    startLocationId,
    endLocationId,
    wheelchairAccessible,
    requireRampOrElevator,
  });

  // Attempt an alternative route by avoiding the first pathway segment of primary route
  let alternativeRoute = null;
  if (primary.routeFound && primary.pathwaysUsed.length > 0) {
    const candidate = computeAccessibleRoute({
      locations,
      pathways,
      startLocationId,
      endLocationId,
      wheelchairAccessible,
      requireRampOrElevator,
      avoidPathwayIds: new Set([primary.pathwaysUsed[0].pathwayId]),
    });
    if (candidate.routeFound) {
      alternativeRoute = candidate;
    }
  }

  return { primaryRoute: primary, alternativeRoute };
}

export async function getActiveObstacles(collegeId) {
  const [blockedPathways, activeVerifiedReports] = await Promise.all([
    CampusPathway.find({
      collegeId,
      $or: [
        { obstructionStatus: { $in: ['blocked', 'partially_blocked'] } },
        { accessibilityStatus: { $in: ['closed', 'inaccessible'] } },
      ],
    })
      .populate('startLocationId', 'name')
      .populate('endLocationId', 'name')
      .lean(),
    Report.find({
      collegeId,
      isVerifiedFact: true,
      verificationStatus: { $in: ['verified', 'maintenance_assigned', 'in_progress'] },
    })
      .select('title issueCategory severity latitude longitude locationText verificationStatus pathwayId')
      .lean(),
  ]);

  return { blockedPathways, activeVerifiedReports };
}
