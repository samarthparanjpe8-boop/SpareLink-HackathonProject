const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Lazily returns a configured Gemini GenerativeModel instance, or null when
 * GEMINI_API_KEY is absent so deterministic forecasting and DB search still work.
 */
function isGeminiConfigured() {
  if (process.env.NODE_ENV === 'test' && process.env.ENABLE_GEMINI_IN_TEST !== 'true') {
    return false;
  }
  const apiKey = process.env.GEMINI_API_KEY;
  return Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
}

function getGeminiModel(options = {}) {
  if (!isGeminiConfigured()) {
    return null;
  }
  const apiKey = process.env.GEMINI_API_KEY;

  const client = new GoogleGenerativeAI(apiKey);
  const modelName = options.model || process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

  return client.getGenerativeModel({
    model: modelName,
    systemInstruction: options.systemInstruction,
    generationConfig: {
      temperature: options.temperature ?? 0.2,
      maxOutputTokens: options.maxOutputTokens ?? 600,
      ...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
    },
  });
}

async function generateTextWithTimeout(model, prompt, timeoutMs = 4000) {
  if (!model) return null;
  let timer;
  try {
    const res = await Promise.race([
      model.generateContent(prompt),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), timeoutMs);
      }),
    ]);
    return res?.response?.text()?.trim() || null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

module.exports = {
  getGeminiModel,
  isGeminiConfigured,
  generateTextWithTimeout,
};
