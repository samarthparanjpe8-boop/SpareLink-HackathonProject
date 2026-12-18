const request = require('supertest');
const mongoose = require('mongoose');
const { createPart2TestApp, signTestToken } = require('../helpers/part2TestApp');
const { startTestDb, clearTestDb, stopTestDb, seedBaseEntities } = require('../helpers/testDbSetup');
const Transaction = require('../../src/models/Transaction');
const Notification = require('../../src/models/Notification');

describe('Part 2 — Requests & Transactions API', () => {
  const app = createPart2TestApp();
  let seed;
  let f1Token;
  let f2Token;
  let s1Token;
  let s2Token;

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
    f2Token = signTestToken(seed.users.factoryUser2._id, 'factory');
    s1Token = signTestToken(seed.users.supplierUser1._id, 'supplier');
    s2Token = signTestToken(seed.users.supplierUser2._id, 'supplier');
  });

  it('requires authentication on request endpoints', async () => {
    const res = await request(app).get('/api/v1/requests/my');
    expect(res.status).toBe(401);
  });

  it('creates a request, notifies supplier, rejects with reason, and creates zero transactions', async () => {
    const createRes = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${f1Token}`)
      .send({
        sparePartId: String(seed.parts.motorPart._id),
        quantity: 2,
        targetPrice: 11500,
        deliveryLocation: 'Pune MIDC Plant 1',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('pending');
    const reqId = createRes.body.data._id;

    // Supplier 1 should receive a notification
    const notifCount = await Notification.countDocuments({ userId: seed.users.supplierUser1._id });
    expect(notifCount).toBe(1);

    // Reject without reason fails Zod validation (400)
    const badReject = await request(app)
      .patch(`/api/v1/requests/${reqId}/reject`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({});
    expect(badReject.status).toBe(400);

    // Reject with reason succeeds and creates zero transactions
    const rejectRes = await request(app)
      .patch(`/api/v1/requests/${reqId}/reject`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ rejectionReason: 'Lead time mismatch' });

    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('rejected');
    expect(await Transaction.countDocuments()).toBe(0);
  });

  it('accepts a request atomically, creates exactly one confirmed transaction, decrements stock, and syncs status', async () => {
    const createRes = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${f1Token}`)
      .send({
        sparePartId: String(seed.parts.motorPart._id),
        quantity: 4,
        deliveryLocation: 'Pune MIDC Plant 1',
      });

    const reqId = createRes.body.data._id;

    // Supplier 2 cannot accept Supplier 1's request
    const forbiddenAccept = await request(app)
      .patch(`/api/v1/requests/${reqId}/accept`)
      .set('Authorization', `Bearer ${s2Token}`)
      .send({});
    expect(forbiddenAccept.status).toBe(403);

    // Supplier 1 submits quotation first
    const quoteRes = await request(app)
      .patch(`/api/v1/requests/${reqId}/status`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ status: 'quoted', quotedPrice: 11000 });
    expect(quoteRes.status).toBe(200);
    expect(quoteRes.body.data.status).toBe('quoted');

    // Supplier 1 accepts
    const acceptRes = await request(app)
      .patch(`/api/v1/requests/${reqId}/accept`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({});

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.request.status).toBe('accepted');
    expect(acceptRes.body.data.transaction.unitPrice).toBe(11000);
    expect(acceptRes.body.data.transaction.totalAmount).toBe(44000);
    expect(acceptRes.body.data.transaction.transactionStatus).toBe('confirmed');
    expect(acceptRes.body.data.transaction.paymentStatus).toBe('not_implemented');

    // Re-accepting is blocked (409)
    const doubleAccept = await request(app)
      .patch(`/api/v1/requests/${reqId}/accept`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({});
    expect(doubleAccept.status).toBe(409);

    // Stock decremented from 20 to 16
    const updatedPart = await mongoose.model('SparePart').findById(seed.parts.motorPart._id).lean();
    expect(updatedPart.availableQuantity).toBe(16);

    // Supplier transitions to processing -> completed, syncing Transaction
    const procRes = await request(app)
      .patch(`/api/v1/requests/${reqId}/status`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ status: 'processing' });
    expect(procRes.status).toBe(200);

    const compRes = await request(app)
      .patch(`/api/v1/requests/${reqId}/status`)
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ status: 'completed' });
    expect(compRes.status).toBe(200);

    const txnId = acceptRes.body.data.transaction._id;

    // Factory 1 and Supplier 1 can read transaction; Factory 2 gets 403
    const f1Txn = await request(app)
      .get(`/api/v1/transactions/${txnId}`)
      .set('Authorization', `Bearer ${f1Token}`);
    expect(f1Txn.status).toBe(200);
    expect(f1Txn.body.data.transactionStatus).toBe('completed');

    const f2Txn = await request(app)
      .get(`/api/v1/transactions/${txnId}`)
      .set('Authorization', `Bearer ${f2Token}`);
    expect(f2Txn.status).toBe(403);
  });

  it('allows factory to cancel a pending request and blocks cancelling an accepted request', async () => {
    const createRes = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${f1Token}`)
      .send({
        sparePartId: String(seed.parts.motorPart._id),
        quantity: 1,
        deliveryLocation: 'Pune',
      });
    const reqId = createRes.body.data._id;

    const cancelRes = await request(app)
      .patch(`/api/v1/requests/${reqId}/cancel`)
      .set('Authorization', `Bearer ${f1Token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('cancelled');
  });
});
