import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { app } from '../src/app';
import { runDemoSeed } from '../src/services/seed/demoSeed';
import { College, Location, Match, Report, User } from '../src/models';

let mongod: MongoMemoryServer;
let vitToken: string;
let vitAdminToken: string;
let cusatToken: string;
let platformToken: string;
let vitLocationId: string;
let cusatLocationId: string;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(), { dbName: 'findit' });
  await runDemoSeed();

  const [vitLogin, vitAdminLogin, cusatLogin, platLogin] = await Promise.all([
    request(app).post('/api/v1/auth/login').send({
      collegeSlug: 'vit-chennai',
      email: 'aarav.nair@vitstudent.demo',
      password: 'CampusUser#2026'
    }),
    request(app).post('/api/v1/auth/login').send({
      collegeSlug: 'vit-chennai',
      email: 'admin@vit.demo',
      password: 'CollegeAdmin#2026'
    }),
    request(app).post('/api/v1/auth/login').send({
      collegeSlug: 'cusat',
      email: 'nikhil.t@cusat.demo',
      password: 'CampusUser#2026'
    }),
    request(app).post('/api/v1/auth/platform-login').send({
      email: 'platform.admin@findit.demo',
      password: 'FindItPlatform#2026'
    })
  ]);

  vitToken = vitLogin.body.data.token;
  vitAdminToken = vitAdminLogin.body.data.token;
  cusatToken = cusatLogin.body.data.token;
  platformToken = platLogin.body.data.token;

  const vit = await College.findOne({ slug: 'vit-chennai' });
  const cusat = await College.findOne({ slug: 'cusat' });
  const vitLoc = await Location.findOne({ tenantId: vit!._id });
  const cusatLoc = await Location.findOne({ tenantId: cusat!._id });
  vitLocationId = String(vitLoc!._id);
  cusatLocationId = String(cusatLoc!._id);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Authentication & Authorization', () => {
  it('registers a new student with valid college code', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      collegeCode: 'VITCHN2026',
      name: 'Test Student',
      email: 'new.student@vitstudent.demo',
      password: 'SecurePassword#123'
    });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
  });

  it('rejects invalid password on login', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      collegeSlug: 'vit-chennai',
      email: 'aarav.nair@vitstudent.demo',
      password: 'WrongPassword!'
    });
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/v1/reports');
    expect(res.status).toBe(401);
  });

  it('blocks ordinary student from College Admin analytics & Platform Admin endpoints', async () => {
    const r1 = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${vitToken}`);
    expect(r1.status).toBe(403);

    const r2 = await request(app)
      .get('/api/v1/platform/colleges')
      .set('Authorization', `Bearer ${vitToken}`);
    expect(r2.status).toBe(403);
  });
});

describe('Strict Multi-Tenant Isolation', () => {
  it('prevents College A user from reading College B reports', async () => {
    const cusat = await College.findOne({ slug: 'cusat' });
    const cusatReport = await Report.findOne({ tenantId: cusat!._id });

    const res = await request(app)
      .get(`/api/v1/reports/${cusatReport!._id}`)
      .set('Authorization', `Bearer ${vitToken}`);
    expect(res.status).toBe(404);
  });

  it('blocks client tenantId header/body manipulation', async () => {
    const cusat = await College.findOne({ slug: 'cusat' });
    const res = await request(app)
      .get('/api/v1/reports')
      .set('Authorization', `Bearer ${vitToken}`)
      .set('x-tenant-id', String(cusat!._id));
    expect(res.status).toBe(403);
  });

  it('prevents College A Admin from managing College B users', async () => {
    const cusat = await College.findOne({ slug: 'cusat' });
    const cusatUser = await User.findOne({ tenantId: cusat!._id, role: 'CAMPUS_USER' });

    const res = await request(app)
      .patch(`/api/v1/college/users/${cusatUser!._id}/status`)
      .set('Authorization', `Bearer ${vitAdminToken}`)
      .send({ status: 'SUSPENDED' });
    expect(res.status).toBe(404);
  });

  it('allows Platform Admin to view platform colleges & analytics', async () => {
    const res = await request(app)
      .get('/api/v1/platform/analytics')
      .set('Authorization', `Bearer ${platformToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.overview.totalColleges).toBeGreaterThanOrEqual(3);
  });
});

describe('Reports, Matching & Atomic Claims Workflow', () => {
  it('creates lost & found reports, generates match without duplicates, and prevents multiple handovers', async () => {
    // 1. Student 1 creates LOST report
    const lostRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${vitToken}`)
      .send({
        type: 'LOST',
        item: {
          name: 'Titanium Smart Watch',
          category: 'ELECTRONICS',
          colour: 'GREY',
          brand: 'Garmin',
          model: 'Fenix',
          description: 'Grey Garmin watch lost near block entrance',
          tags: ['watch', 'garmin', 'grey']
        },
        locationId: vitLocationId,
        eventDate: new Date().toISOString(),
        privateVerification: { description: 'Engraved initials AN on backplate' }
      });
    expect(lostRes.status).toBe(201);
    const lostId = lostRes.body.data.report._id;

    // 2. College Admin logs FOUND report
    const foundRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${vitAdminToken}`)
      .send({
        type: 'FOUND',
        item: {
          name: 'Garmin Smart Watch',
          category: 'ELECTRONICS',
          colour: 'GREY',
          brand: 'Garmin',
          model: 'Fenix',
          description: 'Found grey Garmin watch at entrance',
          tags: ['watch', 'garmin']
        },
        locationId: vitLocationId,
        eventDate: new Date().toISOString(),
        privateVerification: { description: 'Backplate engraved AN' }
      });
    expect(foundRes.status).toBe(201);
    expect(foundRes.body.data.matchesGenerated).toBeGreaterThanOrEqual(1);
    const foundId = foundRes.body.data.report._id;

    // Verify no duplicate match documents exist
    const matchCount = await Match.countDocuments({ lostReportId: lostId, foundReportId: foundId });
    expect(matchCount).toBe(1);

    // 3. Student 1 submits ownership claim
    const claimRes = await request(app)
      .post('/api/v1/claims')
      .set('Authorization', `Bearer ${vitToken}`)
      .send({
        lostReportId: lostId,
        foundReportId: foundId,
        proofDescription: 'The backplate is engraved with my initials AN.'
      });
    expect(claimRes.status).toBe(201);
    const claimId = claimRes.body.data.claim._id;

    // 4. Admin approves claim (atomically reserves found report)
    const approveRes = await request(app)
      .patch(`/api/v1/claims/${claimId}/review`)
      .set('Authorization', `Bearer ${vitAdminToken}`)
      .send({ decision: 'APPROVED', reviewNotes: 'Engraving matches.' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.claim.status).toBe('APPROVED');

    // 5. Admin completes handover
    const completeRes = await request(app)
      .patch(`/api/v1/claims/${claimId}/complete`)
      .set('Authorization', `Bearer ${vitAdminToken}`)
      .send({ handoverNotes: 'Handed over with ID check.' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.claim.status).toBe('COMPLETED');

    // 6. Attempting a second completion must fail with 409 Conflict
    const secondComplete = await request(app)
      .patch(`/api/v1/claims/${claimId}/complete`)
      .set('Authorization', `Bearer ${vitAdminToken}`)
      .send({ handoverNotes: 'Duplicate handover attempt' });
    expect(secondComplete.status).toBe(409);
  });

  it('prevents cross-tenant report creation using another college locationId', async () => {
    const res = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${vitToken}`)
      .send({
        type: 'LOST',
        item: {
          name: 'Cross Tenant Test Item',
          category: 'OTHER',
          description: 'Trying to use CUSAT location from VIT account'
        },
        locationId: cusatLocationId,
        eventDate: new Date().toISOString()
      });
    expect(res.status).toBe(404);
  });
});
