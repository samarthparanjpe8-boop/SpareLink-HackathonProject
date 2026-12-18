const crypto = require('crypto');
const request = require('supertest');
const mongoose = require('mongoose');
const { setupTestDatabase, clearTestDatabase, seedTestIndustries, teardownTestDatabase } = require('../testHelper');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { ensureSingleAdmin } = require('../../src/seeds/admin.seed');

describe('Auth — Forgot/Reset Password & Singular Backend-Only Admin', () => {
  let agroIndustryId;

  beforeAll(async () => {
    await setupTestDatabase();
    await User.init();
  });

  afterAll(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    const industries = await seedTestIndustries();
    agroIndustryId = industries[0]._id;
  });

  it('supports forgot-password and reset-password flow for factory/supplier accounts', async () => {
    const regRes = await request(app).post('/api/v1/auth/register/factory').send({
      name: 'Reset Tester',
      email: 'reset-factory@example.com',
      phone: '9876543210',
      password: 'OldPassword123!',
      companyName: 'Reset Agro Plant',
      industries: [String(agroIndustryId)],
      address: 'MIDC Plot 1',
      city: 'Pune',
      state: 'Maharashtra',
      pinCode: '411001',
      coordinates: [73.8567, 18.5204],
    });
    expect(regRes.status).toBe(201);

    // Request password reset
    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'reset-factory@example.com' });
    expect(forgotRes.status).toBe(200);

    // Verify SHA-256 hash stored on user; simulate raw token to test reset endpoint
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const userDoc = await User.findOne({ email: 'reset-factory@example.com' }).select('+resetPasswordTokenHash');
    expect(userDoc.resetPasswordTokenHash).toBeTruthy();

    userDoc.resetPasswordTokenHash = tokenHash;
    userDoc.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await userDoc.save();

    // Reset password
    const resetRes = await request(app)
      .post(`/api/v1/auth/reset-password/${rawToken}`)
      .send({ password: 'NewPassword456!' });
    expect(resetRes.status).toBe(200);

    // Token cannot be reused
    const reuseRes = await request(app)
      .post(`/api/v1/auth/reset-password/${rawToken}`)
      .send({ password: 'AnotherPassword789!' });
    expect(reuseRes.status).toBe(400);

    // Old password fails, new password succeeds
    const oldLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'reset-factory@example.com', password: 'OldPassword123!' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'reset-factory@example.com', password: 'NewPassword456!' });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.data.token).toBeTruthy();
  });

  it('enforces a singular backend-configured admin and blocks admin login on public auth', async () => {
    const admin1 = await ensureSingleAdmin({
      name: 'Root Admin',
      email: 'admin@sparelink.local',
      password: 'AdminSecretPassword123!',
    });
    expect(admin1.role).toBe('admin');

    // Re-running ensureSingleAdmin updates the single admin rather than creating a second
    const admin2 = await ensureSingleAdmin({
      name: 'Root Admin Updated',
      email: 'admin2@sparelink.local',
      password: 'AdminSecretPassword456!',
    });
    expect(String(admin2._id)).toBe(String(admin1._id));
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);

    // Attempting to directly insert a second admin fails MongoDB partial unique index
    await expect(
      User.create({
        name: 'Rogue Admin',
        email: 'rogue@sparelink.local',
        phone: '1111111111',
        passwordHash: 'hash',
        role: 'admin',
      })
    ).rejects.toThrow();

    // Public login endpoint rejects admin accounts
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin2@sparelink.local', password: 'AdminSecretPassword456!' });
    expect(adminLogin.status).toBe(403);
    expect(adminLogin.body.code).toBe('ADMIN_LOGIN_DISABLED');

    // Forgot password does not issue reset tokens for backend-only admin
    await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'admin2@sparelink.local' });
    const checkAdmin = await User.findById(admin1._id).select('+resetPasswordTokenHash');
    expect(checkAdmin.resetPasswordTokenHash).toBeUndefined();
  });
});
