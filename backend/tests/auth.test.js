const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const {
  setupTestDatabase,
  clearTestDatabase,
  seedTestIndustries,
  teardownTestDatabase,
} = require('./testHelper');
const app = require('../src/app');

describe('Auth, Profiles & Saved Suppliers API', () => {
  let industries = [];

  before(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    industries = await seedTestIndustries();
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('GET /api/v1/health reports connected database', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'connected');
  });

  it('registers a factory, logs in, fetches /me, and updates profile', async () => {
    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');
    const pharma = industries.find((i) => i.slug === 'pharmaceutical-industry');

    const regRes = await request(app)
      .post('/api/v1/auth/register/factory')
      .send({
        name: 'Aarav Patel',
        email: 'aarav@agromills.example.com',
        phone: '9876543210',
        password: 'Password123!',
        companyName: 'Patel Agro Mills Pvt Ltd',
        description: 'Automated rice and grain processing plant',
        industries: [agro._id.toString()],
        machinery: ['Rice Huller', 'Grain Elevator'],
        address: 'Plot 12, MIDC',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
        coordinates: [73.8567, 18.5204],
      });

    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.success, true);
    assert.ok(regRes.body.data.token);
    assert.equal(regRes.body.data.user.role, 'factory');
    assert.equal(regRes.body.data.user.passwordHash, undefined);
    assert.equal(regRes.body.data.profile.companyName, 'Patel Agro Mills Pvt Ltd');
    assert.equal(regRes.body.data.profile.industries.length, 1);

    // Duplicate email rejected
    const dupRes = await request(app)
      .post('/api/v1/auth/register/factory')
      .send({
        name: 'Duplicate',
        email: 'aarav@agromills.example.com',
        phone: '9876543210',
        password: 'Password123!',
        companyName: 'Dup Co',
        industries: [agro._id.toString()],
        address: 'Plot 1',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
        coordinates: [73.85, 18.52],
      });
    assert.equal(dupRes.status, 409);

    // Login
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'aarav@agromills.example.com',
        password: 'Password123!',
      });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);

    // Wrong password rejected
    const badLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'aarav@agromills.example.com',
        password: 'WrongPassword!',
      });
    assert.equal(badLogin.status, 401);

    // GET /auth/me
    const token = loginRes.body.data.token;
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, 'aarav@agromills.example.com');
    assert.equal(meRes.body.data.profile.industries[0].slug, 'agriculture-agro-processing');

    // PUT /factories/profile
    const updateRes = await request(app)
      .put('/api/v1/factories/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        industries: [agro._id.toString(), pharma._id.toString()],
        procurementPreferences: {
          preferredRadiusKm: 250,
          preferredSupplierTypes: ['oem_supplier'],
        },
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.industries.length, 2);
    assert.equal(updateRes.body.data.procurementPreferences.preferredRadiusKm, 250);

    // Factory cannot update supplier profile
    const crossRole = await request(app)
      .put('/api/v1/suppliers/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ businessName: 'Forbidden' });
    assert.equal(crossRole.status, 403);
  });

  it('registers a supplier with multipart upload, updates profile, and tests saved suppliers', async () => {
    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');

    const supRes = await request(app)
      .post('/api/v1/auth/register/supplier')
      .field('name', 'Meera Rao')
      .field('email', 'meera@spares.example.com')
      .field('phone', '9822001122')
      .field('password', 'SupplierPass123!')
      .field('businessName', 'Rao Industrial Bearings')
      .field('supplierType', 'authorised_dealer')
      .field('industriesServed', JSON.stringify([agro._id.toString()]))
      .field('componentCategories', JSON.stringify(['Bearings', 'Belts']))
      .field('brandsSupported', JSON.stringify(['SKF', 'Fenner']))
      .field('address', '88 Industrial Estate')
      .field('city', 'Nashik')
      .field('state', 'Maharashtra')
      .field('pinCode', '422007')
      .field('coordinates', JSON.stringify([73.7898, 19.9975]))
      .field('gstNumber', '27AABCU9603R1ZM')
      .attach('logo', Buffer.from('fake-png-content'), {
        filename: 'logo.png',
        contentType: 'image/png',
      });

    assert.equal(supRes.status, 201);
    assert.equal(supRes.body.data.user.role, 'supplier');
    assert.equal(supRes.body.data.profile.supplierType, 'authorised_dealer');
    assert.ok(supRes.body.data.profile.logoUrl.startsWith('/uploads/supplier-logos/'));

    const supplierId = supRes.body.data.profile._id;
    const supplierToken = supRes.body.data.token;

    // Supplier profile update
    const supUpdate = await request(app)
      .put('/api/v1/suppliers/profile')
      .set('Authorization', `Bearer ${supplierToken}`)
      .send({
        servicesOffered: ['Supply', 'Installation'],
      });
    assert.equal(supUpdate.status, 200);
    assert.deepEqual(supUpdate.body.data.servicesOffered, ['Supply', 'Installation']);

    // Register factory to test SavedSupplier endpoints
    const facRes = await request(app)
      .post('/api/v1/auth/register/factory')
      .send({
        name: 'Factory Buyer',
        email: 'buyer@factory.example.com',
        phone: '9988776655',
        password: 'Password123!',
        companyName: 'Buyer Works',
        industries: [agro._id.toString()],
        address: '101 Lane',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411002',
        coordinates: [73.8567, 18.5204],
      });
    const factoryToken = facRes.body.data.token;

    const saveRes = await request(app)
      .post('/api/v1/factories/saved-suppliers')
      .set('Authorization', `Bearer ${factoryToken}`)
      .send({ supplierId });
    assert.equal(saveRes.status, 201);
    assert.equal(saveRes.body.data.supplier._id, supplierId);

    const listSaved = await request(app)
      .get('/api/v1/factories/saved-suppliers')
      .set('Authorization', `Bearer ${factoryToken}`);
    assert.equal(listSaved.status, 200);
    assert.equal(listSaved.body.data.length, 1);

    const delSaved = await request(app)
      .delete(`/api/v1/factories/saved-suppliers/${supplierId}`)
      .set('Authorization', `Bearer ${factoryToken}`);
    assert.equal(delSaved.status, 200);

    const listAfterDel = await request(app)
      .get('/api/v1/factories/saved-suppliers')
      .set('Authorization', `Bearer ${factoryToken}`);
    assert.equal(listAfterDel.body.data.length, 0);
  });
});
