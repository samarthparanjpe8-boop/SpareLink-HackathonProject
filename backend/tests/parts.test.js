const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const {
  setupTestDatabase,
  clearTestDatabase,
  seedTestIndustries,
  teardownTestDatabase,
} = require('./testHelper');
const app = require('../src/app');

describe('Inventory & Search API', () => {
  let industries = [];
  let supplierAToken = '';
  let supplierBToken = '';
  let factoryToken = '';

  before(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    industries = await seedTestIndustries();

    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');
    const pharma = industries.find((i) => i.slug === 'pharmaceutical-industry');

    const supARes = await request(app)
      .post('/api/v1/auth/register/supplier')
      .send({
        name: 'Supplier A',
        email: 'supa@example.com',
        phone: '9111111111',
        password: 'Password123!',
        businessName: 'Alpha Agro Spares',
        supplierType: 'oem_supplier',
        industriesServed: [agro._id.toString()],
        address: 'MIDC 1',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
        coordinates: [73.8567, 18.5204],
      });
    supplierAToken = supARes.body.data.token;

    const supBRes = await request(app)
      .post('/api/v1/auth/register/supplier')
      .send({
        name: 'Supplier B',
        email: 'supb@example.com',
        phone: '9222222222',
        password: 'Password123!',
        businessName: 'Beta Pharma Refurbished',
        supplierType: 'refurbished_used',
        industriesServed: [pharma._id.toString()],
        address: 'Baddi Zone',
        city: 'Baddi',
        state: 'Himachal Pradesh',
        pinCode: '173205',
        coordinates: [76.7914, 30.9578],
      });
    supplierBToken = supBRes.body.data.token;

    const facRes = await request(app)
      .post('/api/v1/auth/register/factory')
      .send({
        name: 'Factory User',
        email: 'fac@example.com',
        phone: '9333333333',
        password: 'Password123!',
        companyName: 'Test Factory',
        industries: [agro._id.toString()],
        address: 'Road 2',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411002',
        coordinates: [73.8567, 18.5204],
      });
    factoryToken = facRes.body.data.token;
  });

  after(async () => {
    await teardownTestDatabase();
  });

  it('enforces supplier RBAC, creates parts, updates stock, and prevents cross-supplier edits', async () => {
    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');

    // Factory cannot create part
    const forbiddenCreate = await request(app)
      .post('/api/v1/parts')
      .set('Authorization', `Bearer ${factoryToken}`)
      .send({
        name: 'Motor',
        partNumber: 'M-100',
        description: '2 HP motor',
        industryIds: [agro._id.toString()],
        componentCategory: 'Industrial motors',
        manufacturer: 'Siemens',
        price: 12000,
        availableQuantity: 10,
      });
    assert.equal(forbiddenCreate.status, 403);

    // Supplier A creates part with image upload
    const createRes = await request(app)
      .post('/api/v1/parts')
      .set('Authorization', `Bearer ${supplierAToken}`)
      .field('name', '2 HP Induction Motor')
      .field('partNumber', 'SIM-2HP-401')
      .field('description', 'Heavy-duty 3-phase motor for rice huller machinery')
      .field('industryIds', JSON.stringify([agro._id.toString()]))
      .field('machineryCategories', JSON.stringify(['Rice Huller']))
      .field('componentCategory', 'Industrial motors')
      .field('manufacturer', 'Siemens')
      .field('specifications', JSON.stringify({ Power: '2 HP', Voltage: '415V' }))
      .field('price', '14500')
      .field('availableQuantity', '12')
      .field('lowStockThreshold', '5')
      .attach('images', Buffer.from('fake-img'), {
        filename: 'motor.jpg',
        contentType: 'image/jpeg',
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.availabilityStatus, 'in_stock');
    assert.equal(createRes.body.data.images.length, 1);
    const partId = createRes.body.data._id;

    // Supplier B cannot update or delete Supplier A's part
    const crossUpdate = await request(app)
      .put(`/api/v1/parts/${partId}`)
      .set('Authorization', `Bearer ${supplierBToken}`)
      .send({ price: 1 });
    assert.equal(crossUpdate.status, 403);

    const crossDelete = await request(app)
      .delete(`/api/v1/parts/${partId}`)
      .set('Authorization', `Bearer ${supplierBToken}`);
    assert.equal(crossDelete.status, 403);

    // Supplier A updates stock -> low_stock -> out_of_stock
    const lowStockRes = await request(app)
      .patch(`/api/v1/parts/${partId}/stock`)
      .set('Authorization', `Bearer ${supplierAToken}`)
      .send({ availableQuantity: 3 });
    assert.equal(lowStockRes.status, 200);
    assert.equal(lowStockRes.body.data.availabilityStatus, 'low_stock');

    const outStockRes = await request(app)
      .patch(`/api/v1/parts/${partId}/stock`)
      .set('Authorization', `Bearer ${supplierAToken}`)
      .send({ availableQuantity: 0 });
    assert.equal(outStockRes.status, 200);
    assert.equal(outStockRes.body.data.availabilityStatus, 'out_of_stock');

    // Hard delete when unreferenced
    const delUnref = await request(app)
      .delete(`/api/v1/parts/${partId}`)
      .set('Authorization', `Bearer ${supplierAToken}`);
    assert.equal(delUnref.status, 200);
    assert.equal(delUnref.body.data.mode, 'hard');

    const getDeleted = await request(app).get(`/api/v1/parts/${partId}`);
    assert.equal(getDeleted.status, 404);
  });

  it('soft-deletes a part when referenced by a transaction or request', async () => {
    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');

    const createRes = await request(app)
      .post('/api/v1/parts')
      .set('Authorization', `Bearer ${supplierAToken}`)
      .send({
        name: 'Conveyor Drive Roller',
        partNumber: 'CBR-402',
        description: 'Steel drive roller for grain elevator',
        industryIds: [agro._id.toString()],
        componentCategory: 'Rollers',
        manufacturer: 'Fenner',
        price: 4500,
        availableQuantity: 20,
      });
    const partId = createRes.body.data._id;

    // Simulate a transaction record created by Part 2
    await mongoose.connection.db.collection('transactions').insertOne({
      transactionId: 'TXN-2026-000001',
      sparePartId: new mongoose.Types.ObjectId(partId),
      transactionStatus: 'confirmed',
    });

    const delRef = await request(app)
      .delete(`/api/v1/parts/${partId}`)
      .set('Authorization', `Bearer ${supplierAToken}`);
    assert.equal(delRef.status, 200);
    assert.equal(delRef.body.data.mode, 'soft');

    // Part should no longer appear in active search or GET /parts/:id
    const getSoftDeleted = await request(app).get(`/api/v1/parts/${partId}`);
    assert.equal(getSoftDeleted.status, 404);
  });

  it('searches and filters parts across industry, brand, price, condition, and returns facets', async () => {
    const agro = industries.find((i) => i.slug === 'agriculture-agro-processing');
    const pharma = industries.find((i) => i.slug === 'pharmaceutical-industry');

    await request(app)
      .post('/api/v1/parts')
      .set('Authorization', `Bearer ${supplierAToken}`)
      .send({
        name: 'SKF Deep Groove Bearing 6205',
        partNumber: 'SKF-6205-2Z',
        description: 'Sealed bearing for rice huller shaft',
        industryIds: [agro._id.toString()],
        machineryCategories: ['Rice Huller'],
        componentCategory: 'Bearings',
        manufacturer: 'SKF',
        price: 850,
        availableQuantity: 50,
        condition: 'new',
      });

    await request(app)
      .post('/api/v1/parts')
      .set('Authorization', `Bearer ${supplierBToken}`)
      .send({
        name: 'SS316 Sanitary Diaphragm Valve',
        partNumber: 'PHM-VLV-316',
        description: 'Reconditioned cleanroom valve for liquid filling line',
        industryIds: [pharma._id.toString()],
        machineryCategories: ['Liquid Filling Line'],
        componentCategory: 'Stainless-steel valves',
        manufacturer: 'Alfa Laval',
        price: 9200,
        availableQuantity: 4,
        lowStockThreshold: 5,
        condition: 'refurbished',
      });

    // Search by keyword + agro industry
    const agroSearch = await request(app).get(
      `/api/v1/search?q=6205&industryId=${agro._id}`
    );
    assert.equal(agroSearch.status, 200);
    assert.equal(agroSearch.body.data.length, 1);
    assert.equal(agroSearch.body.data[0].partNumber, 'SKF-6205-2Z');
    assert.equal(agroSearch.body.facets.categories[0].value, 'Bearings');
    assert.equal(agroSearch.body.facets.brands[0].value, 'SKF');

    // Filter by condition=refurbished and price range
    const refSearch = await request(app).get(
      '/api/v1/search?condition=refurbished&minPrice=5000&maxPrice=12000'
    );
    assert.equal(refSearch.status, 200);
    assert.equal(refSearch.body.data.length, 1);
    assert.equal(refSearch.body.data[0].condition, 'refurbished');
    assert.equal(refSearch.body.data[0].availabilityStatus, 'low_stock');
    assert.equal(refSearch.body.data[0].supplier.supplierType, 'refurbished_used');

    // Geo radius filter near Pune
    const geoSearch = await request(app).get(
      '/api/v1/search?lat=18.5204&lng=73.8567&radiusKm=50'
    );
    assert.equal(geoSearch.status, 200);
    assert.equal(geoSearch.body.data.length, 1);
    assert.equal(geoSearch.body.data[0].partNumber, 'SKF-6205-2Z');
  });
});
