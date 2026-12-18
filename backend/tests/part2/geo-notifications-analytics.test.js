const request = require('supertest');
const { createPart2TestApp, signTestToken } = require('../helpers/part2TestApp');
const { startTestDb, clearTestDb, stopTestDb, seedBaseEntities } = require('../helpers/testDbSetup');
const Transaction = require('../../src/models/Transaction');
const SparePartRequest = require('../../src/models/SparePartRequest');
const Notification = require('../../src/models/Notification');

describe('Part 2 — Geolocation, Notifications & Factual Analytics', () => {
  const app = createPart2TestApp();
  let seed;
  let f1Token;
  let s1Token;

  beforeAll(async () => {
    await startTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    seed = await seedBaseEntities();
    f1Token = signTestToken(seed.users.factoryUser1._id, 'factory');
    s1Token = signTestToken(seed.users.supplierUser1._id, 'supplier');
  });

  it('discovers nearby suppliers within radiusKm using GeoJSON $geoNear', async () => {
    const res = await request(app)
      .get('/api/v1/geo/nearby-suppliers?lat=18.5204&lng=73.8567&radiusKm=50')
      .set('Authorization', `Bearer ${f1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].businessName).toBe('Test Pune Industrial Spares');
    expect(res.body.data[0].distanceKm).toBeGreaterThan(0);
    expect(res.body.data[0].distanceKm).toBeLessThan(50);
  });

  it('lists and marks notifications as read', async () => {
    await Notification.create([
      {
        userId: seed.users.factoryUser1._id,
        type: 'request_accepted',
        title: 'Accepted',
        message: 'Order confirmed',
      },
      {
        userId: seed.users.factoryUser1._id,
        type: 'request_status',
        title: 'Processing',
        message: 'Order processing',
      },
    ]);

    const listRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.unreadCount).toBe(2);

    const firstId = listRes.body.data.notifications[0]._id;
    const readOne = await request(app)
      .patch(`/api/v1/notifications/${firstId}/read`)
      .set('Authorization', `Bearer ${f1Token}`);
    expect(readOne.status).toBe(200);
    expect(readOne.body.data.isRead).toBe(true);

    const readAll = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(readAll.status).toBe(200);
    expect(readAll.body.data.modifiedCount).toBe(1);
  });

  it('computes factual factory & supplier analytics strictly from confirmed transactions', async () => {
    const req1 = await SparePartRequest.create({
      requestId: 'REQ-2026-A1',
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      quantity: 2,
      deliveryLocation: 'Pune',
      status: 'accepted',
    });
    // Unaccepted request must NOT count as revenue/spend
    await SparePartRequest.create({
      requestId: 'REQ-2026-A2',
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      quantity: 10,
      deliveryLocation: 'Pune',
      status: 'pending',
    });

    await Transaction.create({
      transactionId: 'TXN-2026-A1',
      requestId: req1._id,
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      componentCategory: 'Industrial motors',
      quantity: 2,
      unitPrice: 12000,
      totalAmount: 24000,
      transactionDate: new Date('2026-11-15T00:00:00Z'),
      transactionStatus: 'confirmed',
    });

    const fAnalytics = await request(app)
      .get('/api/v1/analytics/factory')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(fAnalytics.status).toBe(200);
    expect(fAnalytics.body.data.summary.totalTransactions).toBe(1);
    expect(fAnalytics.body.data.summary.totalExpenditure).toBe(24000);
    expect(fAnalytics.body.data.requests.total).toBe(2);

    const sAnalytics = await request(app)
      .get('/api/v1/analytics/supplier')
      .set('Authorization', `Bearer ${s1Token}`);
    expect(sAnalytics.status).toBe(200);
    expect(sAnalytics.body.data.summary.totalRevenue).toBe(24000);
    expect(sAnalytics.body.data.inventory.lowStockListings).toBe(1); // beltPart has 3 <= 5

    // Cross-role guard
    const forbidden = await request(app)
      .get('/api/v1/analytics/supplier')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(forbidden.status).toBe(403);
  });
});
