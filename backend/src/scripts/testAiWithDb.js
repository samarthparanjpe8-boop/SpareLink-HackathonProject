const request = require('supertest');
const { connectDB, disconnectDB } = require('../config/db');
const env = require('../config/env');
const app = require('../app');

async function login(email, password = 'Password123!') {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  if (res.status !== 200 || !res.body?.data?.token) {
    throw new Error(`Login failed for ${email}: status=${res.status} body=${JSON.stringify(res.body)}`);
  }
  return res.body.data.token;
}

async function runLiveAiTest() {
  await connectDB();
  console.log(`\n[AI DB Test] Connected to MongoDB. Gemini configured: ${env.isAiConfigured} (model: ${env.GEMINI_MODEL})`);

  const f1Token = await login('factory1@sparelink.test');
  const f10Token = await login('factory10@sparelink.test');
  const s1Token = await login('supplier1@sparelink.test');

  // 1. Historical Transaction Analysis (Factory 1)
  const txAnalysis = await request(app)
    .get('/api/v1/ai/transaction-analysis')
    .set('Authorization', `Bearer ${f1Token}`);
  console.log('\n1) /ai/transaction-analysis (factory1):', {
    status: txAnalysis.status,
    summary: txAnalysis.body?.data?.summary,
    topPart: txAnalysis.body?.data?.frequentlyPurchasedParts?.[0]?.partName,
  });

  // 2. Demand Forecast — Sufficient Data (Factory 1) vs Insufficient Data (Factory 10)
  const [f1Forecast, f10Forecast] = await Promise.all([
    request(app).get('/api/v1/ai/demand-forecast').set('Authorization', `Bearer ${f1Token}`),
    request(app).get('/api/v1/ai/demand-forecast').set('Authorization', `Bearer ${f10Token}`),
  ]);
  console.log('\n2a) /ai/demand-forecast (factory1 — >= 3 txns):', {
    status: f1Forecast.status,
    hasSufficientData: f1Forecast.body?.data?.hasSufficientData,
    forecastCount: f1Forecast.body?.data?.forecasts?.length,
    samplePrediction: f1Forecast.body?.data?.forecasts?.[0]?.prediction,
  });
  console.log('2b) /ai/demand-forecast (factory10 — < 3 txns):', {
    status: f10Forecast.status,
    hasSufficientData: f10Forecast.body?.data?.hasSufficientData,
    insufficientParts: f10Forecast.body?.data?.insufficientParts,
  });

  // 3. Reorder Recommendations (Factory 1)
  const recs = await request(app)
    .get('/api/v1/ai/reorder-recommendations')
    .set('Authorization', `Bearer ${f1Token}`);
  console.log('\n3) /ai/reorder-recommendations (factory1):', {
    status: recs.status,
    count: recs.body?.data?.recommendations?.length,
    firstExplanation: recs.body?.data?.recommendations?.[0]?.explanation,
  });

  // 4. Industry-Level Demand (Privacy-Gated >= 3 distinct factories)
  const industryDemand = await request(app)
    .get('/api/v1/ai/industry-demand')
    .set('Authorization', `Bearer ${f1Token}`);
  console.log('\n4) /ai/industry-demand:', {
    status: industryDemand.status,
    hasSufficientAggregateData: industryDemand.body?.hasSufficientAggregateData,
    slicesCount: industryDemand.body?.data?.length,
    sampleSlice: industryDemand.body?.data?.[0],
  });

  // 5. Supplier Demand Intelligence (Supplier 1)
  const supInsights = await request(app)
    .get('/api/v1/ai/supplier-insights')
    .set('Authorization', `Bearer ${s1Token}`);
  console.log('\n5) /ai/supplier-insights (supplier1):', {
    status: supInsights.status,
    forecastCount: supInsights.body?.data?.forecasts?.length,
    stockoutRisksCount: supInsights.body?.data?.stockoutRisks?.length,
    slowMovingCount: supInsights.body?.data?.slowMovingParts?.length,
  });

  // 6. Chatbot Tests (Factory & Supplier)
  const chatTests = [
    { label: 'Factory Part Search', token: f1Token, message: 'Find bearings or motors for Rice Huller' },
    { label: 'Factory Purchase Analysis', token: f1Token, message: 'Analyse my purchase history' },
    { label: 'Factory Demand Forecast', token: f1Token, message: 'Predict my next month requirements' },
    { label: 'Factory Vague Clarification', token: f1Token, message: 'I need a part for my machine' },
    { label: 'Supplier Restock Advice', token: s1Token, message: 'Which spare parts should I restock?' },
  ];

  console.log('\n6) /ai/chat results:');
  for (const tc of chatTests) {
    const res = await request(app)
      .post('/api/v1/ai/chat')
      .set('Authorization', `Bearer ${tc.token}`)
      .send({ message: tc.message });
    const d = res.body?.data;
    console.log(`  - [${tc.label}] status=${res.status} intent=${d?.intent} parts=${d?.cards?.parts?.length || 0} reply="${d?.reply}"`);
    if (d?.conversationId) {
      await request(app)
        .delete(`/api/v1/ai/chat/history/${d.conversationId}`)
        .set('Authorization', `Bearer ${tc.token}`);
    }
  }

  await disconnectDB();
  console.log('\n[AI DB Test] Completed successfully.');
}

runLiveAiTest()
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('[AI DB Test] Error:', err);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
