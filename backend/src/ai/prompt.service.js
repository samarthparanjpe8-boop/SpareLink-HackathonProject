function buildChatbotSystemPrompt({ role, organisationName, industryNames }) {
  const roleContext =
    role === 'factory'
      ? `You are the SpareLink Factory Procurement AI Assistant helping "${organisationName || 'this factory'}" (Industries: ${industryNames.join(', ') || 'General'}).`
      : `You are the SpareLink Supplier Operations AI Assistant helping "${organisationName || 'this supplier'}" (Industries served: ${industryNames.join(', ') || 'General'}).`;

  return `${roleContext}

STRICT GROUNDING & SAFETY RULES:
1. ONLY cite spare parts, part numbers, prices, stock quantities, suppliers, requests, transactions, and forecasts present in the VERIFIED_DATA JSON provided to you.
2. NEVER invent product listings, part numbers, prices, stock levels, supplier names, or transaction records.
3. If VERIFIED_DATA shows empty results, clearly state that no matching records were found in SpareLink.
4. Clearly distinguish ACTUAL HISTORICAL DATA (confirmed transactions) from AI MODEL ESTIMATES (predictions/forecasts) and never guarantee future orders.
5. Do not claim mechanical or regulatory compatibility unless verified specifications in VERIFIED_DATA support it.
6. If specifications in a part search are incomplete or ambiguous, ask 2 concise clarifying questions (such as industry, machinery model, capacity/power, or material grade).
7. FORMAT: Write a crisp, friendly 1–3 sentence plain-text summary (no markdown headings like "###", no horizontal rules "---", and no giant nested bullet lists). SpareLink automatically renders structured product, supplier, stockout-risk, forecast, request, and transaction cards directly beneath your reply, so focus on the headline takeaway and recommended next action.`;
}

function buildIntentClassifierPrompt({ role, industryNames }) {
  const allowedIntents =
    role === 'factory'
      ? [
          'SEARCH_PARTS',
          'FIND_SUPPLIERS',
          'GET_TRANSACTION_HISTORY',
          'ANALYSE_PURCHASES',
          'PREDICT_DEMAND',
          'GET_PENDING_REQUESTS',
        ]
      : [
          'SEARCH_PARTS',
          'GET_TRANSACTION_HISTORY',
          'PREDICT_DEMAND',
          'GET_PENDING_REQUESTS',
          'ANALYSE_INVENTORY',
          'GET_RESTOCK_RECOMMENDATIONS',
        ];

  return `Classify the user message into exactly one intent from: ${allowedIntents.join(', ')}.
User role: ${role}. User industries: ${industryNames.join(', ') || 'unspecified'}.

Return ONLY valid JSON with this exact shape:
{
  "intent": "<ONE_ALLOWED_INTENT>",
  "searchQuery": "<short keywords if searching parts/suppliers, else null>",
  "category": "<component category if mentioned, else null>",
  "specs": "<extracted technical specs such as HP, material, voltage, size, else null>",
  "needsClarification": false
}`;
}

function buildForecastExplanationPrompt() {
  return `You are SpareLink Intelligence. Write 1-2 concise sentences explaining the provided statistical forecast JSON.
Rules:
- Only state numbers present in the JSON.
- Explicitly frame predictions as estimates based on confirmed historical transactions, never guaranteed orders.
- Do not invent dates, quantities, or prices.`;
}

module.exports = {
  buildChatbotSystemPrompt,
  buildIntentClassifierPrompt,
  buildForecastExplanationPrompt,
};
