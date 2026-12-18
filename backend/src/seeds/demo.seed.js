const bcrypt = require('bcrypt');
const { connectDB, disconnectDB } = require('../config/db');
const { seedIndustries } = require('./industries.seed');
const User = require('../models/User');
const FactoryProfile = require('../models/FactoryProfile');
const SupplierProfile = require('../models/SupplierProfile');
const SparePart = require('../models/SparePart');
const SavedSupplier = require('../models/SavedSupplier');
const SparePartRequest = require('../models/SparePartRequest');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const ChatConversation = require('../models/ChatConversation');
const AIForecast = require('../models/AIForecast');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');

const DEMO_PASSWORD = 'Password123!';

const INDIAN_HUBS = [
  { city: 'Pune', state: 'Maharashtra', pinCode: '411026', coordinates: [73.847, 18.6298] },
  { city: 'Mumbai', state: 'Maharashtra', pinCode: '400072', coordinates: [72.8856, 19.1136] },
  { city: 'Ahmedabad', state: 'Gujarat', pinCode: '382445', coordinates: [72.6369, 22.9734] },
  { city: 'Chennai', state: 'Tamil Nadu', pinCode: '600058', coordinates: [80.1636, 13.1185] },
  { city: 'Bengaluru', state: 'Karnataka', pinCode: '560058', coordinates: [77.5197, 13.0159] },
  { city: 'Hyderabad', state: 'Telangana', pinCode: '500055', coordinates: [78.4483, 17.5169] },
  { city: 'Gurugram', state: 'Haryana', pinCode: '122015', coordinates: [77.0689, 28.495] },
  { city: 'Ludhiana', state: 'Punjab', pinCode: '141003', coordinates: [75.8573, 30.901] },
  { city: 'Surat', state: 'Gujarat', pinCode: '394221', coordinates: [72.8617, 21.1458] },
  { city: 'Coimbatore', state: 'Tamil Nadu', pinCode: '641021', coordinates: [76.9558, 11.0168] },
];

const BRAND_POOL = [
  'Siemens',
  'SKF',
  'Festo',
  'ABB',
  'Bosch Rexroth',
  'Alfa Laval',
  'Schneider Electric',
  'Fenner',
  'Grundfos',
  'Omron',
];

const SERVICE_POOL = [
  'Supply',
  'Installation',
  'Repair',
  'Custom Machining',
  'Emergency Dispatch',
  'AMC',
];

function daysAgoDate(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function cleanupPreviousDemoData() {
  const existingDemoUsers = await User.find({ email: /@sparelink\.test$/i }).select('_id').lean();
  const demoUserIds = existingDemoUsers.map((u) => u._id);

  if (demoUserIds.length > 0) {
    const [demoFactories, demoSuppliers] = await Promise.all([
      FactoryProfile.find({ userId: { $in: demoUserIds } }).select('_id').lean(),
      SupplierProfile.find({ userId: { $in: demoUserIds } }).select('_id').lean(),
    ]);
    const factoryIds = demoFactories.map((f) => f._id);
    const supplierIds = demoSuppliers.map((s) => s._id);

    await Promise.all([
      Transaction.deleteMany({ transactionId: /^TXN-DEMO-/ }),
      SparePartRequest.deleteMany({ requestId: /^REQ-DEMO-/ }),
      AIForecast.deleteMany({ organisationId: { $in: [...factoryIds, ...supplierIds] } }),
      SavedSupplier.deleteMany({ factoryId: { $in: factoryIds } }),
      Notification.deleteMany({ userId: { $in: demoUserIds } }),
      ChatConversation.deleteMany({ userId: { $in: demoUserIds } }),
      SparePart.deleteMany({ partNumber: /^DEMO-/ }),
      FactoryProfile.deleteMany({ _id: { $in: factoryIds } }),
      SupplierProfile.deleteMany({ _id: { $in: supplierIds } }),
      User.deleteMany({ _id: { $in: demoUserIds } }),
    ]);
  }
}

async function seedDemoDatabase() {
  await cleanupPreviousDemoData();

  // 1. 10 Industries
  const industries = await seedIndustries();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 2. 10 Factory Users + 10 FactoryProfiles
  const factories = [];
  const factoryUsers = [];
  for (let i = 0; i < 10; i += 1) {
    const hub = INDIAN_HUBS[i];
    const primaryIndustry = industries[i % industries.length];
    const secondaryIndustry = industries[(i + 1) % industries.length];

    const user = await User.create({
      name: `Plant Manager ${i + 1}`,
      email: `factory${i + 1}@sparelink.test`,
      phone: `98000001${String(i).padStart(2, '0')}`,
      passwordHash,
      role: 'factory',
      isActive: true,
    });

    const profile = await FactoryProfile.create({
      userId: user._id,
      companyName: `${hub.city} ${primaryIndustry.name.split(' ')[0]} Works #${i + 1}`,
      description: `Demo manufacturing plant operating in ${primaryIndustry.name} and ${secondaryIndustry.name}.`,
      industries: [primaryIndustry._id, secondaryIndustry._id],
      machinery: [
        ...(primaryIndustry.relevantMachinery || []).slice(0, 3),
        ...(secondaryIndustry.relevantMachinery || []).slice(0, 1),
      ],
      address: `Plot ${10 + i * 3}, MIDC Industrial Estate`,
      city: hub.city,
      state: hub.state,
      pinCode: hub.pinCode,
      location: { type: 'Point', coordinates: hub.coordinates },
      procurementPreferences: {
        preferredRadiusKm: 150,
        preferredSupplierTypes: ['oem_supplier', 'industry_specialised', 'authorised_dealer'],
        alertLeadDays: 30,
      },
    });

    factoryUsers.push(user);
    factories.push(profile);
  }

  // 3. 10 Supplier Users + 10 SupplierProfiles (covering all 8 supplier types)
  const suppliers = [];
  const supplierUsers = [];
  for (let i = 0; i < 10; i += 1) {
    const hub = INDIAN_HUBS[i];
    const indA = industries[i % industries.length];
    const indB = industries[(i + 2) % industries.length];
    const supplierType = SUPPLIER_TYPE_LIST[i % SUPPLIER_TYPE_LIST.length];

    const user = await User.create({
      name: `Supplier Director ${i + 1}`,
      email: `supplier${i + 1}@sparelink.test`,
      phone: `99000002${String(i).padStart(2, '0')}`,
      passwordHash,
      role: 'supplier',
      isActive: true,
    });

    const profile = await SupplierProfile.create({
      userId: user._id,
      businessName: `${hub.city} Industrial Spares & Engineering #${i + 1}`,
      description: `Specialised ${supplierType.replace(/_/g, ' ')} serving ${indA.name} and ${indB.name}.`,
      supplierType,
      industriesServed: [indA._id, indB._id],
      machinerySupported: [
        ...(indA.relevantMachinery || []).slice(0, 3),
        ...(indB.relevantMachinery || []).slice(0, 2),
      ],
      componentCategories: [
        ...(indA.componentCategories || []).slice(0, 4),
        ...(indB.componentCategories || []).slice(0, 3),
      ],
      brandsSupported: [
        BRAND_POOL[i % BRAND_POOL.length],
        BRAND_POOL[(i + 3) % BRAND_POOL.length],
        BRAND_POOL[(i + 5) % BRAND_POOL.length],
      ],
      servicesOffered: [
        SERVICE_POOL[0],
        SERVICE_POOL[(i % (SERVICE_POOL.length - 1)) + 1],
      ],
      address: `Unit ${20 + i * 2}, Industrial Phase II`,
      city: hub.city,
      state: hub.state,
      pinCode: hub.pinCode,
      location: {
        type: 'Point',
        // Slight offset from factory hub for realistic nearby geo distances
        coordinates: [
          Number((hub.coordinates[0] + 0.04).toFixed(4)),
          Number((hub.coordinates[1] + 0.03).toFixed(4)),
        ],
      },
      verificationStatus: i < 8 ? 'verified' : 'pending',
    });

    supplierUsers.push(user);
    suppliers.push(profile);
  }

  // 4. 100 SparePart listings (10 per industry across the 10 suppliers)
  const partsToInsert = [];
  let partCounter = 1;
  for (let indIdx = 0; indIdx < industries.length; indIdx += 1) {
    const industry = industries[indIdx];
    const cats = industry.componentCategories || ['Bearings'];
    const machs = industry.relevantMachinery || ['Industrial Machine'];

    for (let j = 0; j < 10; j += 1) {
      const supplier = suppliers[(indIdx + j) % suppliers.length];
      const category = cats[j % cats.length];
      const machinery = machs[j % machs.length];
      const brand = BRAND_POOL[(indIdx + j) % BRAND_POOL.length];
      const condition =
        supplier.supplierType === 'refurbished_used'
          ? j % 2 === 0
            ? 'refurbished'
            : 'used'
          : j === 9
            ? 'refurbished'
            : 'new';

      const availableQuantity = j === 8 ? 2 : j === 9 ? 0 : 12 + ((indIdx + j) % 25);
      const lowStockThreshold = 5;
      const availabilityStatus =
        availableQuantity === 0
          ? 'out_of_stock'
          : availableQuantity <= lowStockThreshold
            ? 'low_stock'
            : 'in_stock';

      partsToInsert.push({
        supplierId: supplier._id,
        name: `${brand} ${category} for ${machinery}`,
        partNumber: `DEMO-${industry.slug.slice(0, 4).toUpperCase()}-${String(partCounter).padStart(3, '0')}`,
        description: `Industrial-grade ${category.toLowerCase()} engineered for ${machinery} in ${industry.name}.`,
        industryIds: [industry._id],
        machineryCategories: [machinery],
        componentCategory: category,
        manufacturer: brand,
        specifications: {
          Grade: indIdx === 1 || indIdx === 3 ? 'SS316 Food/Pharma' : 'Industrial Alloy',
          PowerRating: `${1 + ((indIdx + j) % 5)} HP`,
          WarrantyMonths: condition === 'new' ? '12' : '6',
        },
        images: [],
        price: 1500 + ((indIdx * 700 + j * 450) % 22000),
        currency: 'INR',
        availableQuantity,
        lowStockThreshold,
        minimumOrderQuantity: 1,
        condition,
        availabilityStatus,
        isActive: true,
      });
      partCounter += 1;
    }
  }
  const parts = await SparePart.insertMany(partsToInsert);

  // 5. 140 SparePartRequests + 110 Confirmed Transactions
  const requestsToInsert = [];
  const transactionsToInsert = [];
  let reqSeq = 1;
  let txnSeq = 1;

  // 5a. Recurring 4-cycle history for factories 0..4 on their primary industry parts
  //     (25 * 4 = 100 requests + 100 confirmed transactions with clean 30-45 day intervals)
  for (let fIdx = 0; fIdx < 5; fIdx += 1) {
    const factory = factories[fIdx];
    const factoryUser = factoryUsers[fIdx];
    // Pick 5 parts in this factory's primary industry (parts[fIdx*10 .. fIdx*10+4])
    for (let pOffset = 0; pOffset < 5; pOffset += 1) {
      const part = parts[fIdx * 10 + pOffset];
      const cycleDays = 30 + pOffset * 5;

      for (let cycle = 0; cycle < 4; cycle += 1) {
        const daysAgo = (4 - cycle) * cycleDays;
        const createdDate = daysAgoDate(daysAgo);
        const qty = 2 + ((fIdx + pOffset + cycle) % 5);
        const status = cycle === 3 ? 'accepted' : 'completed';
        const txnStatus = cycle === 3 ? 'confirmed' : 'completed';

        const reqDoc = {
          requestId: `REQ-DEMO-${String(reqSeq).padStart(4, '0')}`,
          factoryId: factory._id,
          supplierId: part.supplierId,
          sparePartId: part._id,
          industryId: part.industryIds[0],
          quantity: qty,
          targetPrice: Math.round(part.price * 0.95),
          quotedPrice: part.price,
          deliveryLocation: `${factory.city}, ${factory.state}`,
          requiredDeliveryDate: daysAgoDate(Math.max(1, daysAgo - 5)),
          additionalRequirements: 'Standard industrial packaging required.',
          status,
          statusHistory: [
            { status: 'pending', changedBy: factoryUser._id, note: 'Request submitted', changedAt: createdDate },
            { status, changedBy: factoryUser._id, note: 'Seeded historical cycle', changedAt: createdDate },
          ],
          createdAt: createdDate,
          updatedAt: createdDate,
        };
        requestsToInsert.push({ reqDoc, txnMeta: { part, qty, createdDate, txnStatus } });
        reqSeq += 1;
      }
    }
  }

  // 5b. 10 additional confirmed transactions across multiple factories in industry 0
  //     so /ai/industry-demand satisfies >= 3 distinct factories privacy threshold
  for (let fIdx = 5; fIdx < 9; fIdx += 1) {
    const factory = factories[fIdx];
    const factoryUser = factoryUsers[fIdx];
    const part = parts[fIdx % 3]; // Industry 0 parts
    const createdDate = daysAgoDate(10 + fIdx);
    const qty = 3 + (fIdx % 4);
    requestsToInsert.push({
      reqDoc: {
        requestId: `REQ-DEMO-${String(reqSeq).padStart(4, '0')}`,
        factoryId: factory._id,
        supplierId: part.supplierId,
        sparePartId: part._id,
        industryId: part.industryIds[0],
        quantity: qty,
        targetPrice: part.price,
        quotedPrice: part.price,
        deliveryLocation: `${factory.city}, ${factory.state}`,
        status: 'completed',
        statusHistory: [{ status: 'completed', changedBy: factoryUser._id, note: 'Confirmed order', changedAt: createdDate }],
        createdAt: createdDate,
        updatedAt: createdDate,
      },
      txnMeta: { part, qty, createdDate, txnStatus: 'completed' },
    });
    reqSeq += 1;
  }

  // 5c. 6 extra confirmed transactions (bringing total confirmed transactions to 110)
  //     Note: factory10 (index 9) intentionally gets only 1 transaction for testing insufficient_data (< 3)
  for (let k = 0; k < 6; k += 1) {
    const fIdx = k === 5 ? 9 : (5 + k) % 9;
    const factory = factories[fIdx];
    const factoryUser = factoryUsers[fIdx];
    const part = parts[(fIdx * 10 + 1) % parts.length];
    const createdDate = daysAgoDate(14 + k * 7);
    const qty = 2 + (k % 3);
    requestsToInsert.push({
      reqDoc: {
        requestId: `REQ-DEMO-${String(reqSeq).padStart(4, '0')}`,
        factoryId: factory._id,
        supplierId: part.supplierId,
        sparePartId: part._id,
        industryId: part.industryIds[0],
        quantity: qty,
        targetPrice: part.price,
        quotedPrice: part.price,
        deliveryLocation: `${factory.city}, ${factory.state}`,
        status: 'accepted',
        statusHistory: [{ status: 'accepted', changedBy: factoryUser._id, note: 'Confirmed order', changedAt: createdDate }],
        createdAt: createdDate,
        updatedAt: createdDate,
      },
      txnMeta: { part, qty, createdDate, txnStatus: 'confirmed' },
    });
    reqSeq += 1;
  }

  // 5d. 30 unaccepted requests (pending, quoted, rejected, cancelled) -> total 140 requests
  const nonAcceptedStatuses = ['pending', 'quoted', 'rejected', 'cancelled'];
  for (let m = 0; m < 30; m += 1) {
    const fIdx = m % factories.length;
    const factory = factories[fIdx];
    const factoryUser = factoryUsers[fIdx];
    const part = parts[(fIdx * 10 + (m % 5) + 5) % parts.length];
    const status = nonAcceptedStatuses[m % nonAcceptedStatuses.length];
    const createdDate = daysAgoDate(m + 1);

    requestsToInsert.push({
      reqDoc: {
        requestId: `REQ-DEMO-${String(reqSeq).padStart(4, '0')}`,
        factoryId: factory._id,
        supplierId: part.supplierId,
        sparePartId: part._id,
        industryId: part.industryIds[0],
        quantity: 1 + (m % 4),
        targetPrice: Math.round(part.price * 0.9),
        ...(status === 'quoted' ? { quotedPrice: Math.round(part.price * 0.96) } : {}),
        ...(status === 'rejected' ? { rejectionReason: 'Specification stock currently unavailable' } : {}),
        deliveryLocation: `${factory.city}, ${factory.state}`,
        requiredDeliveryDate: daysAgoDate(-7),
        status,
        statusHistory: [{ status, changedBy: factoryUser._id, note: `Demo ${status} request`, changedAt: createdDate }],
        createdAt: createdDate,
        updatedAt: createdDate,
      },
      txnMeta: null,
    });
    reqSeq += 1;
  }

  const insertedRequests = await SparePartRequest.insertMany(
    requestsToInsert.map((entry) => entry.reqDoc)
  );

  for (let i = 0; i < requestsToInsert.length; i += 1) {
    const meta = requestsToInsert[i].txnMeta;
    if (!meta) continue;
    const reqDoc = insertedRequests[i];
    transactionsToInsert.push({
      transactionId: `TXN-DEMO-${String(txnSeq).padStart(4, '0')}`,
      requestId: reqDoc._id,
      factoryId: reqDoc.factoryId,
      supplierId: reqDoc.supplierId,
      sparePartId: reqDoc.sparePartId,
      industryId: reqDoc.industryId,
      componentCategory: meta.part.componentCategory,
      quantity: meta.qty,
      unitPrice: meta.part.price,
      totalAmount: Number((meta.qty * meta.part.price).toFixed(2)),
      transactionDate: meta.createdDate,
      transactionStatus: meta.txnStatus,
      paymentStatus: 'not_implemented',
      deliveryStatus: 'not_implemented',
    });
    txnSeq += 1;
  }
  const insertedTxns = await Transaction.insertMany(transactionsToInsert);

  // 6. 15 SavedSuppliers + 30 Notifications + 5 ChatConversations
  const savedPairs = [];
  for (let i = 0; i < 15; i += 1) {
    const fIdx = i % 10;
    const sIdx = (i + (i >= 10 ? 1 : 0)) % 10;
    savedPairs.push({
      factoryId: factories[fIdx]._id,
      supplierId: suppliers[sIdx]._id,
    });
  }
  await SavedSupplier.insertMany(savedPairs);

  const notificationsToInsert = [];
  for (let i = 0; i < 15; i += 1) {
    notificationsToInsert.push({
      userId: factoryUsers[i % 10]._id,
      type: i % 2 === 0 ? 'request_accepted' : 'request_quoted',
      title: i % 2 === 0 ? 'Procurement Request Accepted' : 'Quotation Received',
      message: `Update on demo procurement request #${i + 1}.`,
      link: '/factory/requests',
      isRead: i < 5,
    });
    notificationsToInsert.push({
      userId: supplierUsers[i % 10]._id,
      type: 'request_new',
      title: 'New Spare Part Request',
      message: `A factory submitted a procurement request #${i + 1}.`,
      link: '/supplier/requests',
      isRead: i < 5,
    });
  }
  await Notification.insertMany(notificationsToInsert);

  const chatsToInsert = [];
  for (let i = 0; i < 5; i += 1) {
    chatsToInsert.push({
      userId: factoryUsers[i]._id,
      role: 'factory',
      conversationTitle: 'Spare Parts Discovery',
      messages: [
        { sender: 'user', content: 'Show my pending requests' },
        { sender: 'assistant', content: 'Fetched your current pending/quoted requests from SpareLink.', intent: 'GET_PENDING_REQUESTS' },
      ],
    });
  }
  await ChatConversation.insertMany(chatsToInsert);

  return {
    industries: industries.length,
    users: factoryUsers.length + supplierUsers.length,
    factoryProfiles: factories.length,
    supplierProfiles: suppliers.length,
    spareParts: parts.length,
    requests: insertedRequests.length,
    transactions: insertedTxns.length,
    savedSuppliers: savedPairs.length,
    notifications: notificationsToInsert.length,
    conversations: chatsToInsert.length,
    totalDocuments:
      industries.length +
      factoryUsers.length +
      supplierUsers.length +
      factories.length +
      suppliers.length +
      parts.length +
      insertedRequests.length +
      insertedTxns.length +
      savedPairs.length +
      notificationsToInsert.length +
      chatsToInsert.length,
  };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const summary = await seedDemoDatabase();
      console.log('[Seed] Demo database seeded successfully:', summary);
      console.log('[Seed] Test logins (password for all accounts: Password123!):');
      console.log('  Factories: factory1@sparelink.test .. factory10@sparelink.test');
      console.log('  Suppliers: supplier1@sparelink.test .. supplier10@sparelink.test');
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[Seed] Failed:', err);
      await disconnectDB().catch(() => {});
      process.exit(1);
    }
  })();
}

module.exports = { seedDemoDatabase, DEMO_PASSWORD };
