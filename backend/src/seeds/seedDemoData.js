import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import {
  AuditLog,
  Building,
  CampusLocation,
  CampusPathway,
  College,
  MaintenanceTask,
  Notification,
  Report,
  SystemSetting,
  User,
} from '../models/index.js';
import { AI_DISCLAIMER, ROLES } from '../utils/constants.js';
import { logger } from '../utils/safeLogger.js';
import { hashPassword } from '../utils/security.js';

/**
 * Idempotent Demo Seed for Hackcember RBAC & Workflow Demonstration.
 * IMPORTANT HONESTY NOTES:
 * - Passwords MUST be supplied via DEMO_ACCOUNT_PASSWORD env var (never hardcoded in Git).
 * - All campus buildings/coordinates/pathways are clearly labeled [Demo] and marked
 *   isPilotDataUnverified=true — never presented as verified official campus surveys.
 * - ZERO fake AIAnalysis records are inserted; Gemma 4 runs live on demand.
 */
async function seedDemo() {
  const demoPassword = (process.env.DEMO_ACCOUNT_PASSWORD || '').trim();
  if (demoPassword.length < 8) {
    throw new Error('Set DEMO_ACCOUNT_PASSWORD (min 8 chars) in your environment before running seedDemoData.');
  }

  await connectDatabase(env.mongoUri);
  const passwordHash = await hashPassword(demoPassword);

  // 1. Colleges (Parul University pilot + 2nd college to prove tenant isolation)
  let parul = await College.findOne({ code: 'PU-VAD' });
  if (!parul) {
    parul = await College.create({
      name: 'Parul University, Vadodara',
      code: 'PU-VAD',
      address: 'P.O. Limda, Ta. Waghodia',
      city: 'Vadodara',
      state: 'Gujarat',
      country: 'India',
      verificationStatus: 'approved',
      isPilotDataUnverified: true,
      campusCenter: { lat: 22.2887, lng: 73.3634 },
      notes: 'Pilot institution — [Demo] geometry included for hackathon walkthrough only.',
    });
  } else if (parul.campusCenter?.lat == null) {
    parul.campusCenter = { lat: 22.2887, lng: 73.3634 };
    parul.isPilotDataUnverified = true;
    await parul.save();
  }

  let partner = await College.findOne({ code: 'DPI-01' });
  if (!partner) {
    partner = await College.create({
      name: '[Demo] Partner Institute of Technology',
      code: 'DPI-01',
      address: 'Demo Campus Road',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      verificationStatus: 'approved',
      isPilotDataUnverified: true,
      notes: '[Demo] Second college included to demonstrate multi-college RBAC isolation.',
    });
  }

  // 2. Ensure default system settings exist
  await SystemSetting.updateOne(
    { key: 'upload_policy' },
    {
      $setOnInsert: {
        key: 'upload_policy',
        value: { maxImageMb: 5, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
        description: 'Global image upload size and MIME restrictions.',
      },
    },
    { upsert: true },
  );
  await SystemSetting.updateOne(
    { key: 'ai_policy' },
    {
      $setOnInsert: {
        key: 'ai_policy',
        value: { allowedFamily: 'Google DeepMind Gemma 4 ONLY', disclaimer: AI_DISCLAIMER },
        description: 'Enforced AI model family restriction and user-facing disclaimer.',
      },
    },
    { upsert: true },
  );

  // 3. Demo Users covering ALL 4 RBAC roles (+ 2nd college manager for isolation test)
  async function ensureUser({ fullName, email, role, collegeId, department }) {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        fullName,
        email,
        passwordHash,
        role,
        collegeId,
        department,
        accountStatus: 'active',
        emailVerified: true,
      });
    }
    return user;
  }

  const admin = await ensureUser({
    fullName: 'Demo Platform Admin',
    email: 'admin@rampradar.demo',
    role: ROLES.PLATFORM_ADMIN,
    collegeId: null,
    department: 'RampRadar Platform Ops',
  });
  const mgmt = await ensureUser({
    fullName: 'Demo Accessibility Officer',
    email: 'management@parul.demo',
    role: ROLES.COLLEGE_MANAGEMENT,
    collegeId: parul._id,
    department: 'Campus Accessibility Office',
  });
  const staff = await ensureUser({
    fullName: 'Demo Maintenance Technician',
    email: 'staff@parul.demo',
    role: ROLES.MAINTENANCE_STAFF,
    collegeId: parul._id,
    department: 'Civil & Facilities Maintenance',
  });
  const student = await ensureUser({
    fullName: 'Demo Student Reporter',
    email: 'student@parul.demo',
    role: ROLES.STUDENT,
    collegeId: parul._id,
    department: 'BTech CSE',
  });
  await ensureUser({
    fullName: 'Demo Partner Manager',
    email: 'other.management@dpi.demo',
    role: ROLES.COLLEGE_MANAGEMENT,
    collegeId: partner._id,
    department: 'Partner Facilities Office',
  });

  await College.findByIdAndUpdate(parul._id, { $addToSet: { administratorIds: mgmt._id } });

  // 4. [Demo] Buildings for PU-VAD
  async function ensureBuilding(code, data) {
    let b = await Building.findOne({ collegeId: parul._id, code });
    if (!b) b = await Building.create({ collegeId: parul._id, code, ...data });
    return b;
  }

  const bMain = await ensureBuilding('DEMO-MAB', {
    name: '[Demo] Main Academic Block',
    coordinates: { lat: 22.2889, lng: 73.3629 },
    floors: 4,
    hasElevator: true,
    hasAccessibleEntrance: true,
    hasAccessibleWashroom: true,
    accessibilityNotes: '[Demo] Sample building record — verify real coordinates on-site.',
    isVerified: false,
  });
  const bLib = await ensureBuilding('DEMO-LIB', {
    name: '[Demo] Central Library',
    coordinates: { lat: 22.2896, lng: 73.3642 },
    floors: 3,
    hasElevator: true,
    hasAccessibleEntrance: true,
    hasAccessibleWashroom: true,
    accessibilityNotes: '[Demo] Sample building record — verify real coordinates on-site.',
    isVerified: false,
  });
  const bSci = await ensureBuilding('DEMO-SCI', {
    name: '[Demo] Science & Labs Wing',
    coordinates: { lat: 22.2878, lng: 73.3641 },
    floors: 3,
    hasElevator: false,
    hasAccessibleEntrance: true,
    hasAccessibleWashroom: false,
    accessibilityNotes: '[Demo] Sample building record — verify real coordinates on-site.',
    isVerified: false,
  });

  // 5. [Demo] Campus Locations (Graph Nodes)
  async function ensureLocation(name, data) {
    let loc = await CampusLocation.findOne({ collegeId: parul._id, name });
    if (!loc) loc = await CampusLocation.create({ collegeId: parul._id, name, ...data });
    return loc;
  }

  const locGate = await ensureLocation('[Demo] Campus Main Gate', {
    locationType: 'gate',
    latitude: 22.2882,
    longitude: 73.3621,
    floor: 0,
    accessibilityInfo: { isStepFree: true, hasRamp: true, notes: '[Demo] Step-free entry.' },
    isVerified: false,
  });
  const locMabRamp = await ensureLocation('[Demo] Main Block East Ramp', {
    buildingId: bMain._id,
    locationType: 'ramp_landing',
    latitude: 22.289,
    longitude: 73.3631,
    floor: 0,
    accessibilityInfo: { isStepFree: true, hasRamp: true, notes: '[Demo] Primary ramp landing.' },
    isVerified: false,
  });
  const locPlaza = await ensureLocation('[Demo] Central Plaza Junction', {
    locationType: 'intersection',
    latitude: 22.2888,
    longitude: 73.3636,
    floor: 0,
    accessibilityInfo: { isStepFree: true, notes: '[Demo] Outdoor walkway hub.' },
    isVerified: false,
  });
  const locStairShortcut = await ensureLocation('[Demo] Courtyard Steps Shortcut', {
    locationType: 'intersection',
    latitude: 22.2892,
    longitude: 73.3638,
    floor: 0,
    accessibilityInfo: { isStepFree: false, notes: '[Demo] Stairs only — avoided for wheelchair routes.' },
    isVerified: false,
  });
  const locLibEntry = await ensureLocation('[Demo] Central Library Accessible Entrance', {
    buildingId: bLib._id,
    locationType: 'building_entrance',
    latitude: 22.2895,
    longitude: 73.3642,
    floor: 0,
    qrCheckpointCode: 'LIB-FL0-QR',
    accessibilityInfo: { isStepFree: true, hasRamp: true, hasElevator: true, notes: '[Demo] Indoor QR checkpoint.' },
    isVerified: false,
  });
  const locSciEntry = await ensureLocation('[Demo] Science Wing West Entrance', {
    buildingId: bSci._id,
    locationType: 'building_entrance',
    latitude: 22.2879,
    longitude: 73.364,
    floor: 0,
    accessibilityInfo: { isStepFree: true, hasRamp: true, notes: '[Demo] Ground floor ramp.' },
    isVerified: false,
  });

  // 6. [Demo] Campus Pathways (Graph Edges — demonstrates stairs avoidance & blocked ramp routing!)
  async function ensurePathway(startLoc, endLoc, data) {
    let p = await CampusPathway.findOne({
      collegeId: parul._id,
      startLocationId: startLoc._id,
      endLocationId: endLoc._id,
    });
    if (!p) {
      p = await CampusPathway.create({
        collegeId: parul._id,
        startLocationId: startLoc._id,
        endLocationId: endLoc._id,
        bidirectional: true,
        ...data,
      });
    }
    return p;
  }

  await ensurePathway(locGate, locPlaza, {
    distanceMeters: 95,
    pathwayType: 'walkway',
    surfaceCondition: 'smooth_paved',
    widthMeters: 2.5,
    accessibilityStatus: 'accessible',
    obstructionStatus: 'clear',
    isVerified: true,
    notes: '[Demo] Main paved step-free walkway.',
  });
  await ensurePathway(locGate, locMabRamp, {
    distanceMeters: 70,
    pathwayType: 'ramp',
    hasRamp: true,
    surfaceCondition: 'concrete',
    widthMeters: 1.8,
    accessibilityStatus: 'accessible',
    obstructionStatus: 'clear',
    isVerified: true,
    notes: '[Demo] Ramp approach to Main Block.',
  });
  const blockedRampPath = await ensurePathway(locMabRamp, locPlaza, {
    distanceMeters: 45,
    pathwayType: 'ramp',
    hasRamp: true,
    surfaceCondition: 'concrete',
    widthMeters: 1.5,
    accessibilityStatus: 'accessible',
    obstructionStatus: 'blocked',
    isVerified: true,
    notes: '[Demo] Blocked temporarily by verified report.',
  });
  await ensurePathway(locPlaza, locStairShortcut, {
    distanceMeters: 30,
    pathwayType: 'stairs',
    surfaceCondition: 'concrete',
    widthMeters: 2.0,
    accessibilityStatus: 'inaccessible',
    obstructionStatus: 'clear',
    isVerified: true,
    notes: '[Demo] Short stair shortcut — Dijkstra MUST skip for wheelchair profile.',
  });
  await ensurePathway(locStairShortcut, locLibEntry, {
    distanceMeters: 25,
    pathwayType: 'walkway',
    surfaceCondition: 'smooth_paved',
    widthMeters: 2.0,
    accessibilityStatus: 'accessible',
    obstructionStatus: 'clear',
    isVerified: true,
  });
  await ensurePathway(locPlaza, locLibEntry, {
    distanceMeters: 110,
    pathwayType: 'ramp',
    hasRamp: true,
    surfaceCondition: 'smooth_paved',
    widthMeters: 2.2,
    accessibilityStatus: 'accessible',
    obstructionStatus: 'clear',
    isVerified: true,
    notes: '[Demo] Longer accessible detour bypassing courtyard stairs.',
  });
  await ensurePathway(locPlaza, locSciEntry, {
    distanceMeters: 85,
    pathwayType: 'walkway',
    surfaceCondition: 'uneven',
    widthMeters: 1.8,
    accessibilityStatus: 'caution',
    obstructionStatus: 'clear',
    isVerified: true,
    notes: '[Demo] Minor uneven paving — caution advised.',
  });

  // 7. [Demo] Accessibility Reports spanning the full RBAC workflow (ZERO fake AI records!)
  async function ensureReport(title, data) {
    let r = await Report.findOne({ collegeId: parul._id, title });
    if (!r) {
      r = await Report.create({
        collegeId: parul._id,
        reporterId: student._id,
        title,
        ...data,
      });
    }
    return r;
  }

  const rBlocked = await ensureReport('[Demo] Blocked ramp at Main Block east entrance', {
    buildingId: bMain._id,
    locationId: locMabRamp._id,
    pathwayId: blockedRampPath._id,
    locationText: 'Main Academic Block — East Ramp Landing',
    description: '[Demo] Parked delivery cart blocking the lower half of the wheelchair ramp.',
    issueCategory: 'blocked_ramp',
    severity: 'high',
    latitude: 22.289,
    longitude: 73.3631,
    locationSource: 'manual',
    verificationStatus: 'verified',
    maintenanceStatus: 'not_assigned',
    blocksPathway: true,
    isVerifiedFact: true,
    verifiedBy: mgmt._id,
    verifiedAt: new Date(),
    managementNotes: '[Demo] Confirmed by Accessibility Office; pathway flagged blocked.',
    statusHistory: [
      { previousStatus: null, newStatus: 'submitted', changedBy: student._id, changedByRole: ROLES.STUDENT, note: 'Demo submission.' },
      { previousStatus: 'submitted', newStatus: 'verified', changedBy: mgmt._id, changedByRole: ROLES.COLLEGE_MANAGEMENT, note: 'Verified and linked to ramp pathway.' },
    ],
  });

  blockedRampPath.activeBlockingReportId = rBlocked._id;
  await blockedRampPath.save();

  const rElevator = await ensureReport('[Demo] Central Library elevator out of service', {
    buildingId: bLib._id,
    locationId: locLibEntry._id,
    locationText: 'Central Library — Ground Floor Lift Lobby',
    description: '[Demo] Main elevator doors remain stuck closed with out-of-order sign.',
    issueCategory: 'broken_elevator',
    severity: 'critical',
    latitude: 22.2895,
    longitude: 73.3642,
    locationSource: 'manual',
    verificationStatus: 'maintenance_assigned',
    maintenanceStatus: 'in_progress',
    blocksPathway: false,
    isVerifiedFact: true,
    verifiedBy: mgmt._id,
    verifiedAt: new Date(),
    managementNotes: '[Demo] High priority — assigned to maintenance technician.',
    statusHistory: [
      { previousStatus: null, newStatus: 'submitted', changedBy: student._id, changedByRole: ROLES.STUDENT, note: 'Demo submission.' },
      { previousStatus: 'submitted', newStatus: 'verified', changedBy: mgmt._id, changedByRole: ROLES.COLLEGE_MANAGEMENT, note: 'Verified critical outage.' },
      { previousStatus: 'verified', newStatus: 'maintenance_assigned', changedBy: mgmt._id, changedByRole: ROLES.COLLEGE_MANAGEMENT, note: 'Assigned to Demo Maintenance Technician.' },
    ],
  });

  await ensureReport('[Demo] Uneven paving tiles near Science Wing', {
    buildingId: bSci._id,
    locationId: locSciEntry._id,
    locationText: 'Science & Labs Wing — West Approach',
    description: '[Demo] Loose concrete tiles creating bumps for wheelchair casters.',
    issueCategory: 'uneven_surface',
    severity: 'medium',
    latitude: 22.2879,
    longitude: 73.364,
    locationSource: 'manual',
    verificationStatus: 'awaiting_verification',
    maintenanceStatus: 'not_assigned',
    isVerifiedFact: false,
    statusHistory: [
      { previousStatus: null, newStatus: 'submitted', changedBy: student._id, changedByRole: ROLES.STUDENT, note: 'Submitted for live demo verification.' },
      { previousStatus: 'submitted', newStatus: 'awaiting_verification', changedBy: student._id, changedByRole: ROLES.STUDENT, note: 'Ready for College Management review.' },
    ],
  });

  const rResolved = await ensureReport('[Demo] Obstructed corridor doorway cleared', {
    buildingId: bMain._id,
    locationId: locMabRamp._id,
    locationText: 'Main Academic Block — Ground Corridor',
    description: '[Demo] Folding chairs previously left in front of accessible doorway.',
    issueCategory: 'obstructed_entrance',
    severity: 'low',
    latitude: 22.2889,
    longitude: 73.363,
    locationSource: 'manual',
    verificationStatus: 'resolved',
    maintenanceStatus: 'completed',
    isVerifiedFact: true,
    verifiedBy: mgmt._id,
    verifiedAt: new Date(Date.now() - 2 * 86400000),
    resolvedAt: new Date(Date.now() - 86400000),
    managementNotes: '[Demo] Chairs relocated; doorway verified clear.',
    statusHistory: [
      { previousStatus: null, newStatus: 'submitted', changedBy: student._id, changedByRole: ROLES.STUDENT, note: 'Demo submission.' },
      { previousStatus: 'submitted', newStatus: 'verified', changedBy: mgmt._id, changedByRole: ROLES.COLLEGE_MANAGEMENT, note: 'Verified.' },
      { previousStatus: 'verified', newStatus: 'resolved', changedBy: mgmt._id, changedByRole: ROLES.COLLEGE_MANAGEMENT, note: 'Approved resolution.' },
    ],
  });

  // 8. [Demo] Maintenance Tasks
  let activeTask = await MaintenanceTask.findOne({ collegeId: parul._id, reportId: rElevator._id });
  if (!activeTask) {
    activeTask = await MaintenanceTask.create({
      reportId: rElevator._id,
      collegeId: parul._id,
      assignedBy: mgmt._id,
      assignedStaffId: staff._id,
      priority: 'critical',
      taskDescription: '[Demo] Inspect lift door sensor, post accessible alternate floor notice, and upload after photo.',
      currentStatus: 'in_progress',
      repairNotes: [
        { authorId: staff._id, authorRole: ROLES.MAINTENANCE_STAFF, note: '[Demo] Sensor inspected; awaiting safety check before marking Ready for Verification.' },
      ],
    });
  }

  const doneTask = await MaintenanceTask.findOne({ collegeId: parul._id, reportId: rResolved._id });
  if (!doneTask) {
    await MaintenanceTask.create({
      reportId: rResolved._id,
      collegeId: parul._id,
      assignedBy: mgmt._id,
      assignedStaffId: staff._id,
      priority: 'low',
      taskDescription: '[Demo] Relocate stacked chairs blocking ground floor entrance.',
      currentStatus: 'completed',
      repairNotes: [
        { authorId: staff._id, authorRole: ROLES.MAINTENANCE_STAFF, note: '[Demo] Chairs cleared to storage room.' },
      ],
      completionSubmittedAt: new Date(Date.now() - 86400000 * 1.5),
      completionDate: new Date(Date.now() - 86400000),
      approvedBy: mgmt._id,
    });
  }

  // 9. [Demo] Notifications (only insert if empty for user to stay idempotent)
  if ((await Notification.countDocuments({ userId: student._id })) === 0) {
    await Notification.insertMany([
      {
        userId: student._id,
        collegeId: parul._id,
        notificationType: 'report_verified',
        title: '[Demo] Report Verified',
        message: 'College Management verified your blocked ramp report at Main Academic Block.',
        relatedReportId: rBlocked._id,
      },
      {
        userId: student._id,
        collegeId: parul._id,
        notificationType: 'report_resolved',
        title: '[Demo] Issue Resolved',
        message: 'Management confirmed the obstructed corridor doorway is now clear.',
        relatedReportId: rResolved._id,
        readStatus: true,
        readAt: new Date(),
      },
    ]);
  }
  if ((await Notification.countDocuments({ userId: staff._id })) === 0) {
    await Notification.create({
      userId: staff._id,
      collegeId: parul._id,
      notificationType: 'maintenance_assigned',
      title: '[Demo] Critical Task Assigned',
      message: 'Please inspect the Central Library elevator outage and submit completion proof.',
      relatedReportId: rElevator._id,
    });
  }

  // 10. [Demo] Audit Logs
  if ((await AuditLog.countDocuments({ action: 'demo_seed_initialized' })) === 0) {
    await AuditLog.insertMany([
      { userId: admin._id, actorRole: ROLES.PLATFORM_ADMIN, collegeId: null, action: 'demo_seed_initialized', entityType: 'system', metadata: { note: 'Seeded 4 RBAC demo accounts and 2 colleges.' } },
      { userId: mgmt._id, actorRole: ROLES.COLLEGE_MANAGEMENT, collegeId: parul._id, action: 'report_verified', entityType: 'report', entityId: String(rBlocked._id), metadata: { blocksPathway: true } },
      { userId: mgmt._id, actorRole: ROLES.COLLEGE_MANAGEMENT, collegeId: parul._id, action: 'maintenance_task_assigned', entityType: 'maintenance_task', entityId: String(activeTask._id) },
    ]);
  }

  logger.info('Demo RBAC dataset seeded successfully!', {
    colleges: 2,
    users: 5,
    buildings: 3,
    locations: 6,
    pathways: 7,
    reports: 4,
    tasks: 2,
  });

  await disconnectDatabase();
}

seedDemo().catch(async (err) => {
  logger.error('Demo seed failed', { error: err.message });
  await disconnectDatabase();
  process.exit(1);
});
