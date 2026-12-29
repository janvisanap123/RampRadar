import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import {
  AIAnalysis,
  AuditLog,
  CampusLocation,
  CampusPathway,
  College,
  MaintenanceTask,
  Notification,
  Report,
  User,
} from '../src/models/index.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROLES } from '../src/utils/constants.js';
import { hashPassword } from '../src/utils/security.js';

// Runs REAL MongoDB integration tests ONLY when TEST_MONGODB_URI or MONGODB_URI is provided.
// Never fakes database results or Gemma 4 responses.
const testMongoUri = process.env.TEST_MONGODB_URI || '';
const shouldSkipDb = !testMongoUri;

describe('API Health & Route Validation (no DB required)', () => {
  const app = createApp();

  it('GET /api/v1/health reports Gemma 4 ONLY policy without leaking secrets', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.aiPolicy, 'Gemma 4 ONLY');
    assert.equal('gemmaApiKey' in res.body.data, false);
    assert.equal('mongoUri' in res.body.data, false);
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/v1/analytics/platform');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('returns clean 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it('rejects untrusted CORS origins with 403 CORS_FORBIDDEN', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil.example.com');
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'CORS_FORBIDDEN');
  });

  it('rejects malformed JSON bodies with 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'INVALID_JSON');
  });

  it('rejects tampered encrypted auth cookies with 401 TOKEN_INVALID', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', ['rr_access_token=tampered.cookie.value']);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'TOKEN_INVALID');
  });
});

describe(
  'Full MongoDB Integration Flow (Auth, RBAC, Isolation, Reports, Maintenance, Navigation)',
  { skip: shouldSkipDb ? 'Set TEST_MONGODB_URI to execute live MongoDB integration tests' : false },
  () => {
    const app = createApp();
    let collegeA;
    let collegeB;
    let adminToken;
    let mgmtAToken;
    let studentAToken;
    let staffAToken;
    let mgmtBToken;
    let loc1;
    let loc2;
    let pathwayId;
    let reportId;
    let taskId;

    before(async () => {
      await connectDatabase(testMongoUri);
      collegeA = await College.create({
        name: 'Test College A',
        code: `TCA-${Date.now()}`,
        verificationStatus: 'approved',
      });
      collegeB = await College.create({
        name: 'Test College B',
        code: `TCB-${Date.now()}`,
        verificationStatus: 'approved',
      });
      await User.create({
        fullName: 'Test Platform Admin',
        email: `pa-${Date.now()}@test.local`,
        passwordHash: await hashPassword('AdminPass123!'),
        role: ROLES.PLATFORM_ADMIN,
      }).then(async (u) => {
        const res = await request(app)
          .post('/api/v1/auth/login')
          .send({ email: u.email, password: 'AdminPass123!' });
        adminToken = res.body.data.accessToken;
      });
    });

    after(async () => {
      // Clean up ONLY the temporary test documents created during this suite
      const collegeIds = [collegeA?._id, collegeB?._id].filter(Boolean);
      if (collegeIds.length > 0) {
        if (reportId) {
          const r = await Report.findById(reportId);
          if (r?.imageMetadata?.storageKey) {
            await fs.unlink(path.join(env.uploadDir, r.imageMetadata.storageKey)).catch(() => {});
          }
        }
        await Promise.all([
          AIAnalysis.deleteMany({ collegeId: { $in: collegeIds } }),
          MaintenanceTask.deleteMany({ collegeId: { $in: collegeIds } }),
          Notification.deleteMany({ collegeId: { $in: collegeIds } }),
          AuditLog.deleteMany({ collegeId: { $in: collegeIds } }),
          Report.deleteMany({ collegeId: { $in: collegeIds } }),
          CampusPathway.deleteMany({ collegeId: { $in: collegeIds } }),
          CampusLocation.deleteMany({ collegeId: { $in: collegeIds } }),
          User.deleteMany({ collegeId: { $in: collegeIds } }),
          College.deleteMany({ _id: { $in: collegeIds } }),
        ]);
      }
      await User.deleteMany({ email: /^pa-\d+@test\.local$/ });
      await disconnectDatabase();
    });

    it('supports college management creation, student registration, and staff provisioning', async () => {
      const mA = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'Manager A',
          email: `mgmta-${Date.now()}@test.local`,
          password: 'Password123!',
          role: ROLES.COLLEGE_MANAGEMENT,
          collegeId: String(collegeA._id),
        });
      assert.equal(mA.status, 201);
      mgmtAToken = (
        await request(app)
          .post('/api/v1/auth/login')
          .send({ email: mA.body.data.email, password: 'Password123!' })
      ).body.data.accessToken;

      const mB = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          fullName: 'Manager B',
          email: `mgmtb-${Date.now()}@test.local`,
          password: 'Password123!',
          role: ROLES.COLLEGE_MANAGEMENT,
          collegeId: String(collegeB._id),
        });
      assert.equal(mB.status, 201);
      mgmtBToken = (
        await request(app)
          .post('/api/v1/auth/login')
          .send({ email: mB.body.data.email, password: 'Password123!' })
      ).body.data.accessToken;

      const st = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Student A',
        email: `studenta-${Date.now()}@test.local`,
        password: 'Password123!',
        collegeId: String(collegeA._id),
      });
      assert.equal(st.status, 201);
      studentAToken = st.body.data.accessToken;

      // Verify AES-256-GCM encrypted HttpOnly cookie works end-to-end & hides plaintext JWT
      const setCookies = st.headers['set-cookie'] || [];
      const accessCookie = setCookies.find((c) => c.startsWith('rr_access_token='));
      assert.ok(accessCookie, 'rr_access_token cookie must be set');
      assert.ok(accessCookie.includes('HttpOnly'), 'cookie must be HttpOnly');
      assert.equal(accessCookie.includes('eyJhbGci'), false, 'cookie must NOT contain plaintext JWT');

      const cookieAuth = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [accessCookie.split(';')[0]]);
      assert.equal(cookieAuth.status, 200);
      assert.equal(cookieAuth.body.data.role, ROLES.STUDENT);

      const staff = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${mgmtAToken}`)
        .send({
          fullName: 'Staff A',
          email: `staffa-${Date.now()}@test.local`,
          password: 'Password123!',
          role: ROLES.MAINTENANCE_STAFF,
        });
      assert.equal(staff.status, 201);
      staffAToken = (
        await request(app)
          .post('/api/v1/auth/login')
          .send({ email: staff.body.data.email, password: 'Password123!' })
      ).body.data.accessToken;
    });

    it('enforces multi-college isolation and report verification -> routing -> maintenance -> resolve', async () => {
      loc1 = (
        await request(app)
          .post('/api/v1/campus/locations')
          .set('Authorization', `Bearer ${mgmtAToken}`)
          .send({ name: 'Gate 1', locationType: 'gate', latitude: 22.29, longitude: 73.36, isVerified: true })
      ).body.data;

      loc2 = (
        await request(app)
          .post('/api/v1/campus/locations')
          .set('Authorization', `Bearer ${mgmtAToken}`)
          .send({ name: 'Block 1 Ramp', locationType: 'ramp_landing', latitude: 22.291, longitude: 73.361, isVerified: true })
      ).body.data;

      pathwayId = (
        await request(app)
          .post('/api/v1/campus/pathways')
          .set('Authorization', `Bearer ${mgmtAToken}`)
          .send({
            startLocationId: loc1._id,
            endLocationId: loc2._id,
            distanceMeters: 50,
            pathwayType: 'ramp',
            hasRamp: true,
            isVerified: true,
          })
      ).body.data._id;

      // Student submits report with genuine JPEG magic bytes
      const fakeJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const repRes = await request(app)
        .post('/api/v1/reports')
        .set('Authorization', `Bearer ${studentAToken}`)
        .field('title', 'Blocked entry ramp')
        .field('description', 'Delivery trolley blocking the ramp entrance.')
        .field('issueCategory', 'blocked_ramp')
        .field('severity', 'high')
        .field('latitude', '22.2905')
        .field('longitude', '73.3605')
        .field('pathwayId', pathwayId)
        .attach('image', fakeJpeg, { filename: 'ramp.jpg', contentType: 'image/jpeg' });
      assert.equal(repRes.status, 201);
      reportId = repRes.body.data._id;

      // College B cannot read College A's report!
      const crossCollege = await request(app)
        .get(`/api/v1/reports/${reportId}`)
        .set('Authorization', `Bearer ${mgmtBToken}`);
      assert.equal(crossCollege.status, 403);

      // Gemma 4 unavailable check (no fallback model!)
      if (!env.gemmaApiKey) {
        const aiRes = await request(app)
          .post(`/api/v1/ai/analyze/${reportId}`)
          .set('Authorization', `Bearer ${studentAToken}`);
        assert.equal(aiRes.status, 503);
        assert.equal(aiRes.body.error.code, 'AI_UNAVAILABLE');
      }

      // Management verifies & blocks pathway
      const verRes = await request(app)
        .patch(`/api/v1/reports/${reportId}/status`)
        .set('Authorization', `Bearer ${mgmtAToken}`)
        .send({ verificationStatus: 'verified', blocksPathway: true, pathwayId });
      assert.equal(verRes.status, 200);

      // Navigation now rejects blocked pathway!
      const routeBlocked = await request(app)
        .post('/api/v1/navigation/route')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ startLocationId: loc1._id, endLocationId: loc2._id });
      assert.equal(routeBlocked.body.data.primaryRoute.routeFound, false);

      // Assign maintenance task
      const staffUser = (
        await request(app)
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${staffAToken}`)
      ).body.data;
      const taskRes = await request(app)
        .post('/api/v1/maintenance/tasks')
        .set('Authorization', `Bearer ${mgmtAToken}`)
        .send({
          reportId,
          assignedStaffId: staffUser.id,
          taskDescription: 'Clear trolley obstructing ramp.',
        });
      assert.equal(taskRes.status, 201);
      taskId = taskRes.body.data._id;

      // Staff cannot self-approve completion!
      const selfApprove = await request(app)
        .patch(`/api/v1/maintenance/tasks/${taskId}`)
        .set('Authorization', `Bearer ${staffAToken}`)
        .send({ currentStatus: 'completed' });
      assert.equal(selfApprove.status, 403);

      // Staff submits awaiting_verification
      const staffDone = await request(app)
        .patch(`/api/v1/maintenance/tasks/${taskId}`)
        .set('Authorization', `Bearer ${staffAToken}`)
        .send({ currentStatus: 'awaiting_verification', repairNote: 'Trolley cleared.' });
      assert.equal(staffDone.status, 200);

      // Management approves -> resolves report & reopens pathway!
      const approved = await request(app)
        .patch(`/api/v1/maintenance/tasks/${taskId}`)
        .set('Authorization', `Bearer ${mgmtAToken}`)
        .send({ approvalDecision: 'approve', repairNote: 'Verified ramp is clear.' });
      assert.equal(approved.status, 200);

      const routeRestored = await request(app)
        .post('/api/v1/navigation/route')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ startLocationId: loc1._id, endLocationId: loc2._id });
      assert.equal(routeRestored.body.data.primaryRoute.routeFound, true);
    });
  },
);
