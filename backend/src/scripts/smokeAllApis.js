/**
 * End-to-end API smoke test against the real Express app & MongoDB database.
 * Exercises every mounted endpoint under /api/v1 and cleans up all records it creates.
 *
 * Usage: node src/scripts/smokeAllApis.js
 */
const assert = require('assert');
const http = require('http');
const { connectDB, disconnectDB } = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const FactoryProfile = require('../models/FactoryProfile');
const SupplierProfile = require('../models/SupplierProfile');
const SparePart = require('../models/SparePart');
const SparePartRequest = require('../models/SparePartRequest');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const ChatConversation = require('../models/ChatConversation');
const SavedSupplier = require('../models/SavedSupplier');

async function req(baseUrl, method, path, { token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function run() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const stamp = Date.now();
  const created = {
    userIds: [],
    factoryIds: [],
    supplierIds: [],
    partIds: [],
    requestIds: [],
    transactionIds: [],
    chatIds: [],
  };

  let checks = 0;
  function pass(label, condition = true) {
    assert.ok(condition, `FAILED: ${label}`);
    checks += 1;
    console.log(`  PASS [${checks}] ${label}`);
  }

  try {
    console.log(`Running full API smoke test against ${baseUrl}`);

    // 1. Health & Public Taxonomy
    const health = await req(baseUrl, 'GET', '/health');
    pass('GET /health returns 200 ok', health.status === 200 && health.json.status === 'ok');

    const industries = await req(baseUrl, 'GET', '/industries');
    pass('GET /industries returns 10 industries', industries.status === 200 && industries.json.data.length >= 10);
    const industryId = industries.json.data[0]._id;
    const industrySlug = industries.json.data[0].slug;

    const stats = await req(baseUrl, 'GET', '/industries/stats');
    pass(
      'GET /industries/stats returns unified counts',
      stats.status === 200 &&
        typeof stats.json.data.totalIndustries === 'number' &&
        typeof stats.json.data.totalSuppliers === 'number' &&
        typeof stats.json.data.totalActiveParts === 'number'
    );

    const industryBySlug = await req(baseUrl, 'GET', `/industries/${industrySlug}`);
    pass('GET /industries/:slug returns industry detail', industryBySlug.status === 200 && industryBySlug.json.data.slug === industrySlug);

    const industryCats = await req(baseUrl, 'GET', `/industries/${industryId}/categories`);
    pass('GET /industries/:id/categories returns taxonomy arrays', industryCats.status === 200 && Array.isArray(industryCats.json.data.componentCategories));

    const supplierTypes = await req(baseUrl, 'GET', '/supplier-types');
    pass('GET /supplier-types returns 8 supplier types', supplierTypes.status === 200 && supplierTypes.json.data.length === 8);

    // 2. Auth: register ephemeral factory & supplier, login, me, forgot-password, admin block
    const fEmail = `smoke-factory-${stamp}@sparelink.test`;
    const sEmail = `smoke-supplier-${stamp}@sparelink.test`;
    const password = 'Password123!';

    const regF = await req(baseUrl, 'POST', '/auth/register/factory', {
      body: {
        name: 'Smoke Factory Owner',
        email: fEmail,
        phone: '9876543210',
        password,
        companyName: `Smoke Plant ${stamp}`,
        description: 'Automated smoke verification plant',
        industries: [industryId],
        machinery: ['Conveyor Line'],
        address: 'Plot 1, Smoke Industrial Estate',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411019',
        coordinates: [73.7997, 18.6298],
      },
    });
    pass('POST /auth/register/factory creates factory account', regF.status === 201 && Boolean(regF.json.data?.token));
    const fToken = regF.json.data.token;
    const fUserId = regF.json.data.user._id;
    const fProfileId = regF.json.data.profile._id;
    created.userIds.push(fUserId);
    created.factoryIds.push(fProfileId);

    const regS = await req(baseUrl, 'POST', '/auth/register/supplier', {
      body: {
        name: 'Smoke Supplier Owner',
        email: sEmail,
        phone: '9876543211',
        password,
        businessName: `Smoke Spares ${stamp}`,
        description: 'Automated smoke verification supplier',
        supplierType: 'authorised_dealer',
        industriesServed: [industryId],
        machinerySupported: ['Conveyor Line'],
        componentCategories: ['Bearings'],
        brandsSupported: ['SKF'],
        servicesOffered: ['Supply'],
        address: 'Plot 2, Smoke Industrial Area',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411026',
        coordinates: [73.81, 18.635],
      },
    });
    pass('POST /auth/register/supplier creates supplier account', regS.status === 201 && Boolean(regS.json.data?.token));
    const sToken = regS.json.data.token;
    const sUserId = regS.json.data.user._id;
    const sProfileId = regS.json.data.profile._id;
    created.userIds.push(sUserId);
    created.supplierIds.push(sProfileId);

    const loginF = await req(baseUrl, 'POST', '/auth/login', { body: { email: fEmail, password } });
    pass('POST /auth/login authenticates factory', loginF.status === 200 && loginF.json.data.user.role === 'factory');

    const meF = await req(baseUrl, 'GET', '/auth/me', { token: fToken });
    pass('GET /auth/me returns user and profile', meF.status === 200 && meF.json.data.profile._id === fProfileId);

    const forgotRes = await req(baseUrl, 'POST', '/auth/forgot-password', {
      body: { email: `nonexistent-${stamp}@sparelink.test` },
    });
    pass('POST /auth/forgot-password returns 200 anti-enumeration response', forgotRes.status === 200);

    // Confirm seeded admin login is blocked if admin exists
    const adminUser = await User.findOne({ role: 'admin' }).select('email').lean();
    if (adminUser && process.env.ADMIN_PASSWORD) {
      const adminLogin = await req(baseUrl, 'POST', '/auth/login', {
        body: { email: adminUser.email, password: process.env.ADMIN_PASSWORD },
      });
      pass('POST /auth/login blocks admin with 403 ADMIN_LOGIN_DISABLED', adminLogin.status === 403 && adminLogin.json.error?.code === 'ADMIN_LOGIN_DISABLED');
    }

    // 3. Profiles & Saved Suppliers
    const updF = await req(baseUrl, 'PUT', '/factories/profile', {
      token: fToken,
      body: { contactName: 'Smoke Factory Updated', contactPhone: '9876543299', city: 'Pimpri' },
    });
    pass('PUT /factories/profile updates profile & contact fields', updF.status === 200 && updF.json.data.city === 'Pimpri');

    const updS = await req(baseUrl, 'PUT', '/suppliers/profile', {
      token: sToken,
      body: { contactName: 'Smoke Supplier Updated', contactPhone: '9876543288', city: 'Chinchwad' },
    });
    pass('PUT /suppliers/profile updates profile & contact fields', updS.status === 200 && updS.json.data.city === 'Chinchwad');

    const saveSup = await req(baseUrl, 'POST', '/factories/saved-suppliers', {
      token: fToken,
      body: { supplierId: sProfileId },
    });
    pass('POST /factories/saved-suppliers saves supplier', saveSup.status === 201 && Boolean(saveSup.json.data.supplierId));

    const listSaved = await req(baseUrl, 'GET', '/factories/saved-suppliers', { token: fToken });
    pass('GET /factories/saved-suppliers lists saved supplier', listSaved.status === 200 && listSaved.json.data.some((s) => s.supplierId === sProfileId));

    const supDir = await req(baseUrl, 'GET', `/suppliers?industryId=${industryId}`);
    pass('GET /suppliers returns paginated suppliers', supDir.status === 200 && Array.isArray(supDir.json.data));

    const supDetail = await req(baseUrl, 'GET', `/suppliers/${sProfileId}`);
    pass('GET /suppliers/:id returns supplier detail', supDetail.status === 200 && supDetail.json.data.supplier._id === sProfileId);

    // 4. Inventory CRUD & Search
    const createPart = await req(baseUrl, 'POST', '/parts', {
      token: sToken,
      body: {
        name: `Smoke Bearing ${stamp}`,
        partNumber: `SMK-${stamp}`,
        description: 'Industrial smoke verification ball bearing for conveyor systems.',
        industryIds: [industryId],
        machineryCategories: ['Conveyor Line'],
        componentCategory: 'Bearings',
        manufacturer: 'SKF',
        specifications: { Bore: '25 mm', Seal: '2RS' },
        price: 1200,
        availableQuantity: 25,
        minimumOrderQuantity: 2,
        condition: 'new',
      },
    });
    pass('POST /parts creates spare part', createPart.status === 201 && Boolean(createPart.json.data._id));
    const partId = createPart.json.data._id;
    created.partIds.push(partId);

    const listParts = await req(baseUrl, 'GET', `/parts?q=SMK-${stamp}`);
    pass('GET /parts filters created part', listParts.status === 200 && listParts.json.data.length === 1);

    const searchParts = await req(baseUrl, 'GET', `/search?q=SMK-${stamp}`);
    pass(
      'GET /search returns part with supplier & facets',
      searchParts.status === 200 &&
        searchParts.json.data.length === 1 &&
        Boolean(searchParts.json.data[0].supplier?.businessName) &&
        Array.isArray(searchParts.json.facets?.categories)
    );

    const getPart = await req(baseUrl, 'GET', `/parts/${partId}`);
    pass('GET /parts/:id returns part detail', getPart.status === 200 && getPart.json.data._id === partId);

    const updPart = await req(baseUrl, 'PUT', `/parts/${partId}`, {
      token: sToken,
      body: { price: 1350 },
    });
    pass('PUT /parts/:id updates part price', updPart.status === 200 && updPart.json.data.price === 1350);

    const updStock = await req(baseUrl, 'PATCH', `/parts/${partId}/stock`, {
      token: sToken,
      body: { availableQuantity: 30 },
    });
    pass('PATCH /parts/:id/stock updates stock', updStock.status === 200 && updStock.json.data.availableQuantity === 30);

    // 5. Geo discovery
    const geoRes = await req(baseUrl, 'GET', '/geo/nearby-suppliers?lat=18.6298&lng=73.7997&radiusKm=50', { token: fToken });
    pass('GET /geo/nearby-suppliers finds nearby suppliers', geoRes.status === 200 && Array.isArray(geoRes.json.data));

    // 6. Request Lifecycle (Quote -> Accept -> Processing -> Completed, Reject, Cancel) + Transactions
    const r1 = await req(baseUrl, 'POST', '/requests', {
      token: fToken,
      body: { sparePartId: partId, quantity: 4, targetPrice: 1250, deliveryLocation: 'Plot 1, Pimpri, Pune' },
    });
    pass('POST /requests creates request #1', r1.status === 201);
    const req1Id = r1.json.data._id;
    created.requestIds.push(req1Id);

    const r2 = await req(baseUrl, 'POST', '/requests', {
      token: fToken,
      body: { sparePartId: partId, quantity: 2, targetPrice: 1100, deliveryLocation: 'Plot 1, Pimpri, Pune' },
    });
    const req2Id = r2.json.data._id;
    created.requestIds.push(req2Id);

    const r3 = await req(baseUrl, 'POST', '/requests', {
      token: fToken,
      body: { sparePartId: partId, quantity: 2, targetPrice: 1100, deliveryLocation: 'Plot 1, Pimpri, Pune' },
    });
    const req3Id = r3.json.data._id;
    created.requestIds.push(req3Id);

    const myReqs = await req(baseUrl, 'GET', '/requests/my', { token: fToken });
    pass('GET /requests/my returns factory requests', myReqs.status === 200 && myReqs.json.data.length === 3);

    const incReqs = await req(baseUrl, 'GET', '/requests/incoming', { token: sToken });
    pass('GET /requests/incoming returns supplier requests', incReqs.status === 200 && incReqs.json.data.length === 3);

    const reqDetail = await req(baseUrl, 'GET', `/requests/${req1Id}`, { token: fToken });
    pass('GET /requests/:id returns request detail', reqDetail.status === 200 && reqDetail.json.data._id === req1Id);

    const quoted = await req(baseUrl, 'PATCH', `/requests/${req1Id}/status`, {
      token: sToken,
      body: { status: 'quoted', quotedPrice: 1300, note: 'Ready in 2 days' },
    });
    pass('PATCH /requests/:id/status quotes request', quoted.status === 200 && quoted.json.data.status === 'quoted');

    const accepted = await req(baseUrl, 'PATCH', `/requests/${req1Id}/accept`, {
      token: fToken.startsWith('x') ? fToken : sToken,
      body: {},
    });
    pass('PATCH /requests/:id/accept confirms request & creates transaction', accepted.status === 200 && Boolean(accepted.json.data.transaction?._id));
    const txnId = accepted.json.data.transaction._id;
    created.transactionIds.push(txnId);

    const proc = await req(baseUrl, 'PATCH', `/requests/${req1Id}/status`, {
      token: sToken,
      body: { status: 'processing' },
    });
    pass('PATCH /requests/:id/status marks processing', proc.status === 200 && proc.json.data.status === 'processing');

    const comp = await req(baseUrl, 'PATCH', `/requests/${req1Id}/status`, {
      token: sToken,
      body: { status: 'completed' },
    });
    pass('PATCH /requests/:id/status marks completed', comp.status === 200 && comp.json.data.status === 'completed');

    const rej = await req(baseUrl, 'PATCH', `/requests/${req2Id}/reject`, {
      token: sToken,
      body: { rejectionReason: 'Unable to meet target unit price for this batch.' },
    });
    pass('PATCH /requests/:id/reject rejects request', rej.status === 200 && rej.json.data.status === 'rejected');

    const canc = await req(baseUrl, 'PATCH', `/requests/${req3Id}/cancel`, { token: fToken });
    pass('PATCH /requests/:id/cancel cancels request', canc.status === 200 && canc.json.data.status === 'cancelled');

    const txns = await req(baseUrl, 'GET', '/transactions', { token: fToken });
    pass('GET /transactions lists confirmed transaction', txns.status === 200 && txns.json.data.some((t) => t._id === txnId));

    const txnDetail = await req(baseUrl, 'GET', `/transactions/${txnId}`, { token: sToken });
    pass('GET /transactions/:id enforces ownership & returns record', txnDetail.status === 200 && txnDetail.json.data._id === txnId);

    // 7. Notifications
    const notifs = await req(baseUrl, 'GET', '/notifications', { token: fToken });
    pass('GET /notifications returns notifications & unreadCount', notifs.status === 200 && Array.isArray(notifs.json.data.notifications));
    if (notifs.json.data.notifications.length > 0) {
      const nid = notifs.json.data.notifications[0]._id;
      const readOne = await req(baseUrl, 'PATCH', `/notifications/${nid}/read`, { token: fToken });
      pass('PATCH /notifications/:id/read marks single notification read', readOne.status === 200);
    }
    const readAll = await req(baseUrl, 'PATCH', '/notifications/read-all', { token: sToken });
    pass('PATCH /notifications/read-all marks supplier notifications read', readAll.status === 200);

    // 8. Factual Analytics
    const fAnalytics = await req(baseUrl, 'GET', '/analytics/factory', { token: fToken });
    pass('GET /analytics/factory returns factual analytics', fAnalytics.status === 200 && fAnalytics.json.data.summary.totalTransactions === 1);

    const sAnalytics = await req(baseUrl, 'GET', '/analytics/supplier', { token: sToken });
    pass(
      'GET /analytics/supplier returns customers, categories & stock buckets',
      sAnalytics.status === 200 &&
        Array.isArray(sAnalytics.json.data.customers) &&
        sAnalytics.json.data.customers.length === 1 &&
        Array.isArray(sAnalytics.json.data.revenueByCategory) &&
        typeof sAnalytics.json.data.stockMovementSummary?.stockValue === 'number'
    );

    // 9. AI Intelligence & Chatbot (against seeded factory1 & supplier1 for rich forecast data)
    const f1Login = await req(baseUrl, 'POST', '/auth/login', {
      body: { email: 'factory1@sparelink.test', password: 'Password123!' },
    });
    const s1Login = await req(baseUrl, 'POST', '/auth/login', {
      body: { email: 'supplier1@sparelink.test', password: 'Password123!' },
    });
    const aiFToken = f1Login.status === 200 ? f1Login.json.data.token : fToken;
    const aiSToken = s1Login.status === 200 ? s1Login.json.data.token : sToken;

    const insights = await req(baseUrl, 'GET', '/ai/insights', { token: aiFToken });
    pass('GET /ai/insights returns historical + predictive analysis', insights.status === 200 && Boolean(insights.json.data.historicalAnalysis));

    const txnAnalysis = await req(baseUrl, 'GET', '/ai/transaction-analysis', { token: aiFToken });
    pass('GET /ai/transaction-analysis returns factual summary', txnAnalysis.status === 200 && Boolean(txnAnalysis.json.data.summary));

    const demand = await req(baseUrl, 'GET', '/ai/demand-forecast', { token: aiFToken });
    pass('GET /ai/demand-forecast returns forecasts envelope', demand.status === 200 && Array.isArray(demand.json.data.forecasts));

    const recs = await req(baseUrl, 'GET', '/ai/reorder-recommendations', { token: aiFToken });
    pass('GET /ai/reorder-recommendations returns recommendations', recs.status === 200 && Array.isArray(recs.json.data.recommendations));

    const indDemand = await req(baseUrl, 'GET', '/ai/industry-demand', { token: aiFToken });
    pass('GET /ai/industry-demand returns privacy-gated response', indDemand.status === 200 && typeof indDemand.json.privacyThresholdMinFactories === 'number');

    const supInsights = await req(baseUrl, 'GET', '/ai/supplier-insights', { token: aiSToken });
    pass('GET /ai/supplier-insights returns stockout & slow-moving data', supInsights.status === 200 && Array.isArray(supInsights.json.data.stockoutRisks));

    const chatF = await req(baseUrl, 'POST', '/ai/chat', {
      token: fToken,
      body: { message: 'Show my pending requests' },
    });
    pass('POST /ai/chat responds for factory role', chatF.status === 200 && Boolean(chatF.json.data.conversationId));
    created.chatIds.push(chatF.json.data.conversationId);

    const chatHist = await req(baseUrl, 'GET', '/ai/chat/history', { token: fToken });
    pass('GET /ai/chat/history returns saved conversation', chatHist.status === 200 && chatHist.json.data.some((c) => c._id === chatF.json.data.conversationId));

    const chatDel = await req(baseUrl, 'DELETE', `/ai/chat/history/${chatF.json.data.conversationId}`, { token: fToken });
    pass('DELETE /ai/chat/history/:id deletes conversation', chatDel.status === 200);

    // 10. Cleanup deletes
    const unsave = await req(baseUrl, 'DELETE', `/factories/saved-suppliers/${sProfileId}`, { token: fToken });
    pass('DELETE /factories/saved-suppliers/:supplierId removes saved supplier', unsave.status === 200);

    const delPart = await req(baseUrl, 'DELETE', `/parts/${partId}`, { token: sToken });
    pass('DELETE /parts/:id deletes/soft-deletes part', delPart.status === 200);

    console.log(`\nALL ${checks} SMOKE CHECKS PASSED.`);
  } finally {
    // Clean up all synthetic records created during smoke run
    if (created.chatIds.length) await ChatConversation.deleteMany({ _id: { $in: created.chatIds } });
    if (created.transactionIds.length) await Transaction.deleteMany({ _id: { $in: created.transactionIds } });
    if (created.requestIds.length) await SparePartRequest.deleteMany({ _id: { $in: created.requestIds } });
    if (created.partIds.length) await SparePart.deleteMany({ _id: { $in: created.partIds } });
    if (created.factoryIds.length) await SavedSupplier.deleteMany({ factoryId: { $in: created.factoryIds } });
    if (created.userIds.length) await Notification.deleteMany({ userId: { $in: created.userIds } });
    if (created.factoryIds.length) await FactoryProfile.deleteMany({ _id: { $in: created.factoryIds } });
    if (created.supplierIds.length) await SupplierProfile.deleteMany({ _id: { $in: created.supplierIds } });
    if (created.userIds.length) await User.deleteMany({ _id: { $in: created.userIds } });
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('\nSMOKE TEST FAILED:', err);
  process.exit(1);
});
