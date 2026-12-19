const mongoose = require('mongoose');
const { z } = require('zod');
const ChatConversation = require('../models/ChatConversation');
const SparePartRequest = require('../models/SparePartRequest');
const { REQUEST_STATUSES } = require('../constants/statuses');
const { getGeminiModel, generateTextWithTimeout } = require('../config/gemini');
const { Part2Error } = require('../utils/part2Helpers');
const { buildChatbotSystemPrompt, buildIntentClassifierPrompt } = require('./prompt.service');
const { analyseOrganisationTransactions } = require('./transaction-analysis.service');
const { generateForecastsForOrganisation, getSupplierDemandInsights } = require('./forecast.service');
const { listTransactions } = require('../services/transaction.service');
const { findNearbySuppliers } = require('../services/geo.service');

const FACTORY_INTENTS = [
  'SEARCH_PARTS',
  'FIND_SUPPLIERS',
  'GET_TRANSACTION_HISTORY',
  'ANALYSE_PURCHASES',
  'PREDICT_DEMAND',
  'GET_PENDING_REQUESTS',
];

const SUPPLIER_INTENTS = [
  'SEARCH_PARTS',
  'GET_TRANSACTION_HISTORY',
  'PREDICT_DEMAND',
  'GET_PENDING_REQUESTS',
  'ANALYSE_INVENTORY',
  'GET_RESTOCK_RECOMMENDATIONS',
];

const intentExtractionSchema = z.object({
  intent: z.string(),
  searchQuery: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  specs: z.string().nullable().optional(),
  needsClarification: z.boolean().optional(),
});

function deterministicClassifyIntent(message, role) {
  const lower = message.toLowerCase();

  if (lower.includes('pending') || lower.includes('request')) {
    return { intent: 'GET_PENDING_REQUESTS', searchQuery: null, category: null, specs: null };
  }
  if (role === 'supplier' && (lower.includes('restock') || lower.includes('stockout') || lower.includes('replenish'))) {
    return { intent: 'GET_RESTOCK_RECOMMENDATIONS', searchQuery: null, category: null, specs: null };
  }
  if (role === 'supplier' && (lower.includes('inventory') || lower.includes('low stock') || lower.includes('slow'))) {
    return { intent: 'ANALYSE_INVENTORY', searchQuery: null, category: null, specs: null };
  }
  if (lower.includes('predict') || lower.includes('forecast') || lower.includes('next month') || lower.includes('future') || lower.includes('need')) {
    if (lower.includes('i need') && !lower.includes('next month') && !lower.includes('future')) {
      return { intent: 'SEARCH_PARTS', searchQuery: message, category: null, specs: null };
    }
    return { intent: 'PREDICT_DEMAND', searchQuery: null, category: null, specs: null };
  }
  if (role === 'factory' && (lower.includes('analyse') || lower.includes('analyze') || lower.includes('frequent') || lower.includes('spend'))) {
    return { intent: 'ANALYSE_PURCHASES', searchQuery: null, category: null, specs: null };
  }
  if (lower.includes('transaction') || lower.includes('history') || lower.includes('orders')) {
    return { intent: 'GET_TRANSACTION_HISTORY', searchQuery: null, category: null, specs: null };
  }
  if (role === 'factory' && lower.includes('purchase')) {
    return { intent: 'ANALYSE_PURCHASES', searchQuery: null, category: null, specs: null };
  }
  if (role === 'supplier' && (lower.includes('sales') || lower.includes('demand') || lower.includes('analyse') || lower.includes('analyze'))) {
    return { intent: 'PREDICT_DEMAND', searchQuery: null, category: null, specs: null };
  }
  if (role === 'factory' && (lower.includes('supplier') || lower.includes('vendor') || lower.includes('dealer') || lower.includes('near'))) {
    return { intent: 'FIND_SUPPLIERS', searchQuery: message, category: null, specs: null };
  }

  return { intent: 'SEARCH_PARTS', searchQuery: message, category: null, specs: null };
}

async function classifyUserIntent({ message, role, industryNames }) {
  const allowed = role === 'factory' ? FACTORY_INTENTS : SUPPLIER_INTENTS;
  const fallback = deterministicClassifyIntent(message, role);

  const model = getGeminiModel({
    systemInstruction: buildIntentClassifierPrompt({ role, industryNames }),
    temperature: 0,
    maxOutputTokens: 200,
    responseMimeType: 'application/json',
  });

  if (!model) return fallback;

  try {
    const rawText = await generateTextWithTimeout(model, message, 3500);
    if (!rawText) return fallback;
    const parsedJson = JSON.parse(rawText);
    const validated = intentExtractionSchema.safeParse(parsedJson);
    if (!validated.success || !allowed.includes(validated.data.intent)) {
      return fallback;
    }
    return validated.data;
  } catch {
    return fallback;
  }
}

function buildSearchRegexTerms(text) {
  const stopWords = new Set([
    'i', 'need', 'a', 'an', 'the', 'for', 'my', 'find', 'show', 'me', 'search',
    'spare', 'part', 'parts', 'machine', 'machinery', 'please', 'near', 'factory',
    'equipment', 'suppliers', 'supplier', 'with', 'and', 'or', 'in', 'of', 'to',
  ]);
  return String(text || '')
    .replace(/[^\w\s.-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t.toLowerCase()))
    .slice(0, 6);
}

async function executeSearchParts({ extracted, message, role, profile }) {
  const SparePart = mongoose.model('SparePart');
  const rawQuery = [extracted.searchQuery, extracted.category, extracted.specs]
    .filter(Boolean)
    .join(' ') || message;
  const terms = buildSearchRegexTerms(rawQuery);

  // Detect overly vague search queries with no concrete part/spec keywords
  if (terms.length === 0) {
    return {
      needsClarification: true,
      clarifyingMessage:
        'Could you share a few more details so I can search verified SpareLink inventory accurately? For example: the part name or part number, required capacity/rating (e.g., HP, pressure, size, material), and target machinery or industry.',
      verifiedData: { parts: [] },
      cards: { parts: [], suppliers: [] },
      links: [{ label: 'Browse All Spare Parts', path: role === 'factory' ? '/factory/parts' : '/supplier/inventory' }],
    };
  }

  const orConditions = terms.flatMap((term) => {
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return [
      { name: regex },
      { partNumber: regex },
      { componentCategory: regex },
      { manufacturer: regex },
      { description: regex },
      { machineryCategories: regex },
    ];
  });

  const filter = { isActive: true, $or: orConditions };
  if (role === 'supplier' && profile?._id) {
    filter.supplierId = profile._id;
  }

  const parts = await SparePart.find(filter)
    .populate('supplierId', 'businessName supplierType city state verificationStatus')
    .populate('industryIds', 'name slug')
    .limit(6)
    .lean();

  const partCards = parts.map((p) => ({
    _id: p._id,
    name: p.name,
    partNumber: p.partNumber,
    manufacturer: p.manufacturer,
    componentCategory: p.componentCategory,
    price: p.price,
    currency: p.currency || 'INR',
    availableQuantity: p.availableQuantity,
    availabilityStatus: p.availabilityStatus,
    condition: p.condition || 'new',
    supplierName: p.supplierId?.businessName || 'Verified Supplier',
    supplierType: p.supplierId?.supplierType || null,
    location: p.supplierId ? `${p.supplierId.city}, ${p.supplierId.state}` : null,
  }));

  return {
    needsClarification: false,
    verifiedData: { matchedCount: partCards.length, parts: partCards },
    cards: { parts: partCards, suppliers: [] },
    links: [
      {
        label: 'Open Spare Parts Search',
        path: role === 'factory' ? `/factory/parts?q=${encodeURIComponent(terms.join(' '))}` : '/supplier/inventory',
      },
    ],
  };
}

async function executeFindSuppliers({ extracted, message, profile }) {
  const SupplierProfile = mongoose.model('SupplierProfile');
  const Industry = mongoose.model('Industry');
  const terms = buildSearchRegexTerms(extracted.searchQuery || message);

  let matchedIndustryIds = [];
  if (terms.length > 0) {
    const industryDocs = await Industry.find({
      isActive: true,
      $or: terms.map((t) => ({ name: new RegExp(t, 'i') })),
    })
      .select('_id')
      .lean();
    matchedIndustryIds = industryDocs.map((d) => d._id);
  }
  if (matchedIndustryIds.length === 0 && Array.isArray(profile.industries)) {
    matchedIndustryIds = profile.industries;
  }

  let suppliers = [];
  const coords = profile.location?.coordinates;
  if (Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
    suppliers = await findNearbySuppliers({
      lng: coords[0],
      lat: coords[1],
      radiusKm: profile.procurementPreferences?.preferredRadiusKm || 250,
      industryId: matchedIndustryIds[0] ? String(matchedIndustryIds[0]) : undefined,
      limit: 6,
    });
  }

  if (suppliers.length === 0) {
    const query = matchedIndustryIds.length
      ? { industriesServed: { $in: matchedIndustryIds } }
      : {};
    suppliers = await SupplierProfile.find(query)
      .select('businessName supplierType componentCategories brandsSupported city state verificationStatus')
      .limit(6)
      .lean();
  }

  const supplierCards = suppliers.map((s) => ({
    _id: s._id,
    businessName: s.businessName,
    supplierType: s.supplierType,
    city: s.city,
    state: s.state,
    verificationStatus: s.verificationStatus,
    componentCategories: s.componentCategories || [],
    distanceKm: s.distanceKm ?? null,
  }));

  return {
    verifiedData: { matchedCount: supplierCards.length, suppliers: supplierCards },
    cards: { parts: [], suppliers: supplierCards },
    links: [{ label: 'Explore Supplier Network', path: '/factory/suppliers' }],
  };
}

async function executeAuthorizedTool({ intent, extracted, message, role, profile }) {
  if (intent === 'SEARCH_PARTS') {
    return executeSearchParts({ extracted, message, role, profile });
  }

  if (intent === 'FIND_SUPPLIERS' && role === 'factory') {
    return executeFindSuppliers({ extracted, message, profile });
  }

  if (intent === 'GET_TRANSACTION_HISTORY') {
    const result = await listTransactions({
      role,
      profileId: profile._id,
      query: { page: 1, limit: 8 },
    });
  return {
    verifiedData: {
      totalTransactions: result.pagination.total,
      recentTransactions: result.items.map((t) => ({
        transactionId: t.transactionId,
        partName: t.sparePartId?.name,
        partNumber: t.sparePartId?.partNumber,
        quantity: t.quantity,
        totalAmount: t.totalAmount,
        status: t.transactionStatus,
        date: t.transactionDate,
      })),
    },
    cards: {
      parts: [],
      suppliers: [],
      transactions: result.items.slice(0, 6).map((t) => ({
        _id: t._id,
        transactionId: t.transactionId,
        partName: t.sparePartId?.name || 'Spare Part',
        partNumber: t.sparePartId?.partNumber || '',
        quantity: t.quantity,
        totalAmount: t.totalAmount,
        status: t.transactionStatus,
        date: t.transactionDate,
      })),
    },
    links: [
        {
          label: 'View Full Transaction History',
          path: role === 'factory' ? '/factory/transactions' : '/supplier/transactions',
        },
      ],
    };
  }

  if (intent === 'ANALYSE_PURCHASES' && role === 'factory') {
    const analysis = await analyseOrganisationTransactions({
      organisationId: profile._id,
      organisationType: 'factory',
    });
    return {
      verifiedData: analysis,
      cards: { parts: [], suppliers: [] },
      links: [{ label: 'Open SpareLink Intelligence', path: '/factory/intelligence' }],
    };
  }

  if (intent === 'PREDICT_DEMAND') {
    const forecast = await generateForecastsForOrganisation({
      organisationId: profile._id,
      organisationType: role,
      horizonDays: 30,
      persist: false,
    });
    const forecastCards = (forecast.forecasts || []).slice(0, 6).map((f) => ({
      sparePartId: f.sparePartId,
      name: f.part?.name || 'Spare Part',
      partNumber: f.part?.partNumber || '',
      availableQuantity: f.part?.availableQuantity ?? null,
      confirmedTransactions: f.history?.confirmedTransactions ?? 0,
      predictedReorderDate: f.prediction?.predictedReorderDate || null,
      daysUntilReorder: f.prediction?.daysUntilReorder ?? null,
      predictedDemandForHorizon: f.prediction?.predictedDemandForHorizon ?? 0,
      minQty: f.prediction?.predictedQuantityRange?.min ?? 0,
      maxQty: f.prediction?.predictedQuantityRange?.max ?? 0,
      estimatedExpenditure: f.prediction?.estimatedExpenditure ?? 0,
      confidence: f.prediction?.confidence || 'medium',
    }));
    return {
      verifiedData: {
        isEstimate: true,
        ...forecast,
      },
      cards: { parts: [], suppliers: [], forecasts: forecastCards },
      links: [
        {
          label: 'Open Demand Forecasts',
          path: role === 'factory' ? '/factory/intelligence' : '/supplier/intelligence',
        },
      ],
    };
  }

  if (intent === 'GET_PENDING_REQUESTS') {
    const scopeField = role === 'factory' ? 'factoryId' : 'supplierId';
    const pending = await SparePartRequest.find({
      [scopeField]: profile._id,
      status: { $in: [REQUEST_STATUSES.PENDING, REQUEST_STATUSES.QUOTED] },
    })
      .populate('sparePartId', 'name partNumber')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const requestCards = pending.slice(0, 6).map((r) => ({
      _id: r._id,
      requestId: r.requestId,
      partName: r.sparePartId?.name || 'Spare Part',
      partNumber: r.sparePartId?.partNumber || '',
      quantity: r.quantity,
      status: r.status,
      createdAt: r.createdAt,
    }));
    return {
      verifiedData: {
        pendingCount: pending.length,
        requests: pending.map((r) => ({
          requestId: r.requestId,
          partName: r.sparePartId?.name,
          partNumber: r.sparePartId?.partNumber,
          quantity: r.quantity,
          status: r.status,
          createdAt: r.createdAt,
        })),
      },
      cards: { parts: [], suppliers: [], requests: requestCards },
      links: [
        {
          label: role === 'factory' ? 'View My Requests' : 'View Incoming Requests',
          path: role === 'factory' ? '/factory/requests' : '/supplier/requests',
        },
      ],
    };
  }

  if ((intent === 'ANALYSE_INVENTORY' || intent === 'GET_RESTOCK_RECOMMENDATIONS') && role === 'supplier') {
    const insights = await getSupplierDemandInsights({
      supplierId: profile._id,
      horizonDays: 30,
    });
    const riskCards = (insights.stockoutRisks || []).slice(0, 6).map((r) => ({
      sparePartId: r.sparePartId,
      name: r.name || 'Spare Part',
      partNumber: r.partNumber || '',
      availableQuantity: r.availableQuantity ?? 0,
      lowStockThreshold: r.lowStockThreshold ?? 5,
      predictedDemandForHorizon: r.predictedDemandForHorizon ?? 0,
      recommendedRestockQty: r.recommendedRestockQty ?? 0,
      riskLevel: r.riskLevel || 'medium',
    }));
    const forecastCards = (insights.forecasts || []).slice(0, 6).map((f) => ({
      sparePartId: f.sparePartId,
      name: f.part?.name || 'Spare Part',
      partNumber: f.part?.partNumber || '',
      availableQuantity: f.part?.availableQuantity ?? null,
      confirmedTransactions: f.history?.confirmedTransactions ?? 0,
      predictedReorderDate: f.prediction?.predictedReorderDate || null,
      daysUntilReorder: f.prediction?.daysUntilReorder ?? null,
      predictedDemandForHorizon: f.prediction?.predictedDemandForHorizon ?? 0,
      minQty: f.prediction?.predictedQuantityRange?.min ?? 0,
      maxQty: f.prediction?.predictedQuantityRange?.max ?? 0,
      estimatedExpenditure: f.prediction?.estimatedExpenditure ?? 0,
      confidence: f.prediction?.confidence || 'medium',
    }));
    return {
      verifiedData: insights,
      cards: { parts: [], suppliers: [], stockoutRisks: riskCards, forecasts: forecastCards },
      links: [
        { label: 'Manage Inventory', path: '/supplier/inventory' },
        { label: 'Open Supplier Intelligence', path: '/supplier/intelligence' },
      ],
    };
  }

  return {
    verifiedData: { note: 'Unsupported intent for your role.' },
    cards: { parts: [], suppliers: [] },
    links: [],
  };
}

function buildDeterministicReply({ intent, role, toolResult }) {
  if (toolResult.needsClarification) {
    return toolResult.clarifyingMessage;
  }

  const data = toolResult.verifiedData || {};

  switch (intent) {
    case 'SEARCH_PARTS':
      return data.parts?.length
        ? `I found ${data.parts.length} matching spare part(s) in SpareLink inventory. Please verify exact technical specifications before submitting a request.`
        : 'No matching spare parts were found in active SpareLink inventory for those criteria. Try broadening your keywords or checking another industry category.';
    case 'FIND_SUPPLIERS':
      return data.suppliers?.length
        ? `I found ${data.suppliers.length} matching supplier(s) serving your industry requirements.`
        : 'No matching suppliers were found for those filters.';
    case 'GET_PENDING_REQUESTS':
      return data.pendingCount
        ? `You currently have ${data.pendingCount} pending/quoted procurement request(s).`
        : 'You have no pending or quoted requests right now.';
    case 'GET_TRANSACTION_HISTORY':
      return data.totalTransactions
        ? `You have ${data.totalTransactions} confirmed transaction(s) on record. Showing the most recent ${data.recentTransactions.length}.`
        : 'You do not have any confirmed transactions yet.';
    case 'ANALYSE_PURCHASES':
      return data.summary?.totalTransactions
        ? `Confirmed procurement summary: ${data.summary.totalTransactions} transaction(s) totalling ${data.summary.totalAmount} across ${data.summary.distinctPartsCount} distinct spare part(s).`
        : 'No confirmed purchase history is available to analyse yet.';
    case 'PREDICT_DEMAND':
      return data.hasSufficientData
        ? `Model Estimate: Found ${data.forecasts.length} part(s) with sufficient transaction history (>= 3 confirmed orders) for a 30-day demand estimate. Please note these are statistical estimates, not guaranteed orders.`
        : data.insufficientDataReason || 'Insufficient confirmed transaction history to generate demand predictions (at least 3 confirmed transactions per part are required).';
    case 'ANALYSE_INVENTORY':
    case 'GET_RESTOCK_RECOMMENDATIONS':
      return `Supplier Intelligence Summary: ${data.stockoutRisks?.length || 0} item(s) flagged for low stock or stockout risk, and ${data.slowMovingParts?.length || 0} slow-moving item(s) with zero confirmed sales in the last 90 days.`;
    default:
      return role === 'factory'
        ? 'Here is the verified information from your factory account.'
        : 'Here is the verified information from your supplier account.';
  }
}

async function generateGroundedReply({ message, intent, role, organisationName, industryNames, toolResult }) {
  const fallback = buildDeterministicReply({ intent, role, toolResult });
  if (toolResult.needsClarification) return fallback;

  const model = getGeminiModel({
    systemInstruction: buildChatbotSystemPrompt({ role, organisationName, industryNames }),
    temperature: 0.2,
    maxOutputTokens: 450,
  });

  if (!model) return fallback;

  try {
    const prompt = `User question: "${message}"\nIntent: ${intent}\nVERIFIED_DATA:\n${JSON.stringify(
      toolResult.verifiedData
    )}`;
    const text = await generateTextWithTimeout(model, prompt, 4000);
    return text || fallback;
  } catch {
    return fallback;
  }
}

async function processChatMessage({ user, profile, message, conversationId }) {
  if (!['factory', 'supplier'].includes(user.role)) {
    throw new Part2Error('Chatbot is available only to factory and supplier accounts.', 403, 'FORBIDDEN');
  }

  const Industry = mongoose.model('Industry');
  const industryIds = user.role === 'factory' ? profile.industries || [] : profile.industriesServed || [];
  const industryDocs = industryIds.length
    ? await Industry.find({ _id: { $in: industryIds } }).select('name').lean()
    : [];
  const industryNames = industryDocs.map((i) => i.name);

  let conversation = null;
  if (conversationId) {
    conversation = await ChatConversation.findOne({ _id: conversationId, userId: user._id });
    if (!conversation) {
      throw new Part2Error('Chat conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
    }
  } else {
    conversation = new ChatConversation({
      userId: user._id,
      role: user.role,
      conversationTitle: message.slice(0, 60),
      messages: [],
    });
  }

  const extracted = await classifyUserIntent({ message, role: user.role, industryNames });
  const toolResult = await executeAuthorizedTool({
    intent: extracted.intent,
    extracted,
    message,
    role: user.role,
    profile,
  });

  const organisationName =
    user.role === 'factory' ? profile.companyName : profile.businessName;

  const reply = await generateGroundedReply({
    message,
    intent: extracted.intent,
    role: user.role,
    organisationName,
    industryNames,
    toolResult,
  });

  conversation.messages.push(
    { sender: 'user', content: message, createdAt: new Date() },
    {
      sender: 'assistant',
      content: reply,
      intent: extracted.intent,
      cards: toolResult.cards,
      links: toolResult.links,
      createdAt: new Date(),
    }
  );
  conversation.expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  await conversation.save();

  return {
    conversationId: conversation._id,
    intent: extracted.intent,
    reply,
    cards: toolResult.cards,
    links: toolResult.links,
    verifiedSummary: toolResult.verifiedData,
  };
}

async function getChatHistory(userId) {
  return ChatConversation.find({ userId })
    .select('conversationTitle role messages createdAt updatedAt')
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();
}

async function deleteChatConversation(userId, conversationId) {
  const deleted = await ChatConversation.findOneAndDelete({
    _id: conversationId,
    userId,
  }).lean();
  if (!deleted) {
    throw new Part2Error('Chat conversation not found.', 404, 'CONVERSATION_NOT_FOUND');
  }
  return deleted;
}

module.exports = {
  FACTORY_INTENTS,
  SUPPLIER_INTENTS,
  classifyUserIntent,
  processChatMessage,
  getChatHistory,
  deleteChatConversation,
};
