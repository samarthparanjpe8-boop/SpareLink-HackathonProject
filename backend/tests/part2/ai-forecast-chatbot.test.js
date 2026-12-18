const request = require('supertest');
const mongoose = require('mongoose');
const { createPart2TestApp, signTestToken } = require('../helpers/part2TestApp');
const { startTestDb, clearTestDb, stopTestDb, seedBaseEntities } = require('../helpers/testDbSetup');
const Transaction = require('../../src/models/Transaction');
const AIForecast = require('../../src/models/AIForecast');

async function seedConfirmedTransaction({ factoryId, supplierId, sparePartId, industryId, category, quantity, unitPrice, daysAgo, suffix }) {
  return Transaction.create({
    transactionId: `TXN-TEST-${suffix}-${Math.random().toString(36).slice(2, 7)}`,
    requestId: new mongoose.Types.ObjectId(),
    factoryId,
    supplierId,
    sparePartId,
    industryId,
    componentCategory: category,
    quantity,
    unitPrice,
    totalAmount: quantity * unitPrice,
    transactionDate: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
    transactionStatus: 'confirmed',
  });
}

describe('Part 2 — SpareLink Intelligence (Forecasting, Privacy & AI Chatbot)', () => {
  const app = createPart2TestApp();
  let seed;
  let f1Token;
  let f2Token;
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
    f2Token = signTestToken(seed.users.factoryUser2._id, 'factory');
    s1Token = signTestToken(seed.users.supplierUser1._id, 'supplier');
  });

  it('handles insufficient transaction history (< 3 transactions) without fabricating predictions', async () => {
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Industrial motors',
      quantity: 2,
      unitPrice: 12000,
      daysAgo: 20,
      suffix: 'INS1',
    });

    const res = await request(app)
      .get('/api/v1/ai/demand-forecast')
      .set('Authorization', `Bearer ${f1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.hasSufficientData).toBe(false);
    expect(res.body.data.forecasts).toHaveLength(0);
    expect(res.body.data.insufficientParts).toHaveLength(1);
    expect(res.body.data.insufficientParts[0].confidence).toBe('insufficient_data');
  });

  it('generates deterministic reorder forecasts & persists AIForecast when >= 3 confirmed transactions exist', async () => {
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.beltPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Conveyor belts',
      quantity: 4,
      unitPrice: 4000,
      daysAgo: 90,
      suffix: 'F1',
    });
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.beltPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Conveyor belts',
      quantity: 5,
      unitPrice: 4000,
      daysAgo: 60,
      suffix: 'F2',
    });
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.beltPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Conveyor belts',
      quantity: 6,
      unitPrice: 4000,
      daysAgo: 30,
      suffix: 'F3',
    });

    const recRes = await request(app)
      .get('/api/v1/ai/reorder-recommendations')
      .set('Authorization', `Bearer ${f1Token}`);

    expect(recRes.status).toBe(200);
    expect(recRes.body.data.hasSufficientData).toBe(true);
    expect(recRes.body.data.recommendations).toHaveLength(1);
    const rec = recRes.body.data.recommendations[0];
    expect(rec.history.confirmedTransactions).toBe(3);
    expect(rec.history.averageIntervalDays).toBe(30);
    expect(rec.prediction.predictedQuantityRange.expected).toBeGreaterThanOrEqual(4);
    expect(['high', 'medium', 'low']).toContain(rec.prediction.confidence);
    expect(await AIForecast.countDocuments({ organisationId: seed.profiles.factory1._id })).toBe(1);

    // Supplier insights detect stockout risk for beltPart (availableQuantity 3 < predicted demand)
    const supRes = await request(app)
      .get('/api/v1/ai/supplier-insights')
      .set('Authorization', `Bearer ${s1Token}`);
    expect(supRes.status).toBe(200);
    expect(supRes.body.data.stockoutRisks.length).toBeGreaterThanOrEqual(1);
    expect(supRes.body.data.slowMovingParts.some((p) => p.partNumber === 'MTR-2HP-AG')).toBe(true);
  });

  it('enforces >= 3 distinct factories privacy threshold on /api/v1/ai/industry-demand', async () => {
    // Only 2 distinct factories -> suppressed
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Industrial motors',
      quantity: 2,
      unitPrice: 12000,
      daysAgo: 10,
      suffix: 'P1',
    });
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory2._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Industrial motors',
      quantity: 3,
      unitPrice: 12000,
      daysAgo: 8,
      suffix: 'P2',
    });

    const suppressedRes = await request(app)
      .get('/api/v1/ai/industry-demand')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(suppressedRes.status).toBe(200);
    expect(suppressedRes.body.hasSufficientAggregateData).toBe(false);
    expect(suppressedRes.body.data).toHaveLength(0);

    // Add 3rd distinct factory -> now aggregate is released without company names
    const thirdFactoryId = new mongoose.Types.ObjectId();
    await seedConfirmedTransaction({
      factoryId: thirdFactoryId,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Industrial motors',
      quantity: 4,
      unitPrice: 12000,
      daysAgo: 5,
      suffix: 'P3',
    });

    const allowedRes = await request(app)
      .get('/api/v1/ai/industry-demand')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.body.hasSufficientAggregateData).toBe(true);
    expect(allowedRes.body.data[0].distinctFactoryCount).toBe(3);
    expect(allowedRes.body.data[0].totalQuantity).toBe(9);
  });

  it('grounds chatbot responses in real DB records, asks clarifying questions when vague, and enforces tenant isolation', async () => {
    // Factory 1 creates a confidential transaction; Factory 2 must NEVER see it
    await seedConfirmedTransaction({
      factoryId: seed.profiles.factory1._id,
      supplierId: seed.profiles.supplier1._id,
      sparePartId: seed.parts.motorPart._id,
      industryId: seed.industries.agroIndustry._id,
      category: 'Industrial motors',
      quantity: 7,
      unitPrice: 12000,
      daysAgo: 5,
      suffix: 'CHAT1',
    });

    // 1. Factory searches real part
    const searchChat = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${f1Token}`)
      .send({ message: 'I need a 2 HP motor for an agro-processing machine' });

    expect(searchChat.status).toBe(200);
    expect(searchChat.body.data.intent).toBe('SEARCH_PARTS');
    expect(searchChat.body.data.cards.parts).toHaveLength(1);
    expect(searchChat.body.data.cards.parts[0].partNumber).toBe('MTR-2HP-AG');

    // 2. Vague query triggers clarification instead of guessing
    const vagueChat = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${f1Token}`)
      .send({ message: 'I need a part for my machine' });
    expect(vagueChat.status).toBe(200);
    expect(vagueChat.body.data.cards.parts).toHaveLength(0);
    expect(vagueChat.body.data.reply.toLowerCase()).toContain('more details');

    // 3. Cross-tenant isolation: Factory 2 asks for transaction history -> 0 records
    const f2HistoryChat = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${f2Token}`)
      .send({ message: 'Show my transaction history' });
    expect(f2HistoryChat.status).toBe(200);
    expect(f2HistoryChat.body.data.verifiedSummary.totalTransactions).toBe(0);

    // 4. Supplier asks for restock recommendations
    const supplierChat = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${s1Token}`)
      .send({ message: 'Which spare parts should I restock?' });
    expect(supplierChat.status).toBe(200);
    expect(supplierChat.body.data.intent).toBe('GET_RESTOCK_RECOMMENDATIONS');

    // 5. Chat history retrieval & deletion
    const historyRes = await request(app)
      .get('/api/v1/ai/chat/history')
      .set('Authorization', `Bearer ${f1Token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.length).toBeGreaterThanOrEqual(2);

    const convId = searchChat.body.data.conversationId;
    const delRes = await request(app)
      .delete(`/api/v1/ai/chat/history/${convId}`)
      .set('Authorization', `Bearer ${f1Token}`);
    expect(delRes.status).toBe(200);
  });
});
