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

describe('Industry & Supplier Classification API', () => {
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

  it('seeds all 10 industries idempotently and exposes industry & category endpoints', async () => {
    // Re-running seed should still yield 10 industries
    const secondSeed = await seedTestIndustries();
    assert.equal(secondSeed.length, 10);

    const listRes = await request(app).get('/api/v1/industries');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 10);

    const searchRes = await request(app).get('/api/v1/industries?search=pharma');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.length, 1);
    assert.equal(searchRes.body.data[0].slug, 'pharmaceutical-industry');

    const bySlugRes = await request(app).get('/api/v1/industries/pharmaceutical-industry');
    assert.equal(bySlugRes.status, 200);
    assert.equal(bySlugRes.body.data.name, 'Pharmaceutical Industry');
    assert.ok(bySlugRes.body.data.counts);

    const catsRes = await request(app).get(
      `/api/v1/industries/${industries[0]._id}/categories`
    );
    assert.equal(catsRes.status, 200);
    assert.ok(Array.isArray(catsRes.body.data.subcategories));
    assert.ok(Array.isArray(catsRes.body.data.relevantMachinery));
    assert.ok(Array.isArray(catsRes.body.data.componentCategories));

    const statsRes = await request(app).get('/api/v1/industries/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.industries, 10);
  });

  it('returns all 8 supplier types and filters suppliers by industry, type, and geo radius', async () => {
    const typesRes = await request(app).get('/api/v1/supplier-types');
    assert.equal(typesRes.status, 200);
    assert.equal(typesRes.body.data.length, 8);

    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');
    const auto = industries.find((i) => i.slug === 'automotive-industry');

    // Pune supplier (Agro, OEM)
    const s1 = await request(app)
      .post('/api/v1/auth/register/supplier')
      .send({
        name: 'Supplier One',
        email: 's1@example.com',
        phone: '9000000001',
        password: 'Password123!',
        businessName: 'Pune Agro OEM Spares',
        supplierType: 'oem_supplier',
        industriesServed: [agro._id.toString()],
        componentCategories: ['Bearings', 'Rollers'],
        brandsSupported: ['SKF'],
        address: 'Chakan MIDC',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '410501',
        coordinates: [73.8567, 18.5204],
      });
    assert.equal(s1.status, 201);

    // Delhi supplier (Automotive, Refurbished)
    const s2 = await request(app)
      .post('/api/v1/auth/register/supplier')
      .send({
        name: 'Supplier Two',
        email: 's2@example.com',
        phone: '9000000002',
        password: 'Password123!',
        businessName: 'Delhi Auto Rebuilt Parts',
        supplierType: 'refurbished_used',
        industriesServed: [auto._id.toString()],
        componentCategories: ['Hydraulic cylinders'],
        brandsSupported: ['Bosch'],
        address: 'Okhla Phase 2',
        city: 'New Delhi',
        state: 'Delhi',
        pinCode: '110020',
        coordinates: [77.209, 28.6139],
      });
    assert.equal(s2.status, 201);

    // Filter by industryId
    const agroSuppliers = await request(app).get(`/api/v1/suppliers?industryId=${agro._id}`);
    assert.equal(agroSuppliers.status, 200);
    assert.equal(agroSuppliers.body.data.length, 1);
    assert.equal(agroSuppliers.body.data[0].businessName, 'Pune Agro OEM Spares');

    // Filter by supplierType
    const refSuppliers = await request(app).get('/api/v1/suppliers?supplierType=refurbished_used');
    assert.equal(refSuppliers.status, 200);
    assert.equal(refSuppliers.body.data.length, 1);
    assert.equal(refSuppliers.body.data[0].businessName, 'Delhi Auto Rebuilt Parts');

    // Geo radius filter near Pune (50 km)
    const nearPune = await request(app).get(
      '/api/v1/suppliers?lat=18.5204&lng=73.8567&radiusKm=50'
    );
    assert.equal(nearPune.status, 200);
    assert.equal(nearPune.body.data.length, 1);
    assert.equal(nearPune.body.data[0].businessName, 'Pune Agro OEM Spares');
    assert.equal(typeof nearPune.body.data[0].distanceKm, 'number');

    // Supplier detail endpoint
    const detailRes = await request(app).get(
      `/api/v1/suppliers/${s1.body.data.profile._id}`
    );
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.supplier.businessName, 'Pune Agro OEM Spares');
    assert.ok(Array.isArray(detailRes.body.data.parts));
  });
});
