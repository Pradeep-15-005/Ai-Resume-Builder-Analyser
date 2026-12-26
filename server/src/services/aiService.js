import { config, getAiConfigStatus } from '../config.js';

export class AiServiceError extends Error {
  constructor(message, { code = 'AI_ERROR', status = 502, details = null } = {}) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function ensureConfigured() {
  const status = getAiConfigStatus();
  if (!status.configured) {
    throw new AiServiceError(
      `AI provider is not configured on the server. Missing environment variable(s): ${status.missingFields.join(', ')}. Add them to your .env file and restart the backend.`,
      {
        code: 'AI_NOT_CONFIGURED',
        status: 503,
        details: { missingFields: status.missingFields },
      }
    );
  }
  return config.ai;
}

function extractJsonText(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new AiServiceError('The AI provider returned an empty response.', {
      code: 'AI_EMPTY_RESPONSE',
      status: 502,
    });
  }

  let cleaned = rawText.trim();
  // Strip optional markdown code fences
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  // Try parsing directly
  try {
    return JSON.parse(cleaned);
  } catch {
    // Try extracting the outermost JSON object
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through
      }
    }
    throw new AiServiceError('The AI provider returned an invalid JSON format. Please try again.', {
      code: 'AI_INVALID_JSON',
      status: 502,
    });
  }
}

function extractSafeUpstreamMessage(bodyText) {
  try {
    const parsed = JSON.parse(String(bodyText || ''));
    const msg = parsed?.error?.message || parsed?.message || '';
    if (typeof msg === 'string' && msg.trim()) {
      return msg
        .replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[redacted]')
        .replace(/sk-[0-9A-Za-z\-_]{10,}/g, '[redacted]')
        .slice(0, 260);
    }
  } catch {
    // Non-JSON response body
  }
  return '';
}

function mapHttpError(status, bodyText) {
  const safeLower = String(bodyText || '').toLowerCase();
  const upstreamMsg = extractSafeUpstreamMessage(bodyText);
  if (status === 401 || status === 403) {
    return new AiServiceError(
      'AI API authentication failed. Please verify AI_API_KEY and provider permissions in the server .env file.',
      { code: 'AI_AUTH_FAILED', status: 502 }
    );
  }
  if (status === 429) {
    const isQuota = safeLower.includes('quota') || safeLower.includes('insufficient_quota') || safeLower.includes('resource_exhausted');
    return new AiServiceError(
      isQuota
        ? 'AI API quota has been exhausted. Please wait or update your API plan/key in the server .env file.'
        : 'AI API rate limit reached. Please wait a moment and try again.',
      { code: isQuota ? 'AI_QUOTA_EXCEEDED' : 'AI_RATE_LIMITED', status: 429 }
    );
  }
  if (status === 404) {
    const detail = upstreamMsg ? ` Provider message: ${upstreamMsg}` : '';
    return new AiServiceError(
      `Configured AI model or endpoint was not found. Please verify AI_MODEL and AI_BASE_URL (or check GET /api/settings/models).${detail}`,
      { code: 'AI_MODEL_NOT_FOUND', status: 502 }
    );
  }
  if (status >= 500) {
    return new AiServiceError(
      'The upstream AI service is temporarily unavailable. Please try again shortly.',
      { code: 'AI_UPSTREAM_ERROR', status: 503 }
    );
  }
  const detail = upstreamMsg ? ` Provider message: ${upstreamMsg}` : '';
  return new AiServiceError(
    `AI provider request failed (HTTP ${status}). Please check your provider configuration and try again.${detail}`,
    { code: 'AI_REQUEST_FAILED', status: 502 }
  );
}

async function fetchWithTimeout(url, options, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new AiServiceError('AI request timed out. Please try again.', {
        code: 'AI_TIMEOUT',
        status: 504,
      });
    }
    throw new AiServiceError('Unable to reach the configured AI provider. Check network connectivity and AI_BASE_URL.', {
      code: 'AI_NETWORK_ERROR',
      status: 502,
    });
  } finally {
    clearTimeout(timer);
  }
}

function resolveGeminiBaseUrl(baseUrl) {
  const cleaned = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return 'https://generativelanguage.googleapis.com/v1beta';
  if (/^https:\/\/generativelanguage\.googleapis\.com$/i.test(cleaned)) {
    return `${cleaned}/v1beta`;
  }
  return cleaned;
}

function normalizeGeminiModel(model) {
  return String(model || '').trim().replace(/^models\//i, '');
}

async function callGemini({ model, apiKey, baseUrl }, { systemPrompt, userPrompt }) {
  const root = resolveGeminiBaseUrl(baseUrl);
  const cleanModel = normalizeGeminiModel(model);
  const url = `${root}/models/${encodeURIComponent(cleanModel)}:generateContent`;

  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.35,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw mapHttpError(response.status, errBody);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts;
  const text = Array.isArray(parts) ? parts.map((p) => p?.text || '').join('') : '';
  return text;
}

async function callOpenAiCompatible({ model, apiKey, baseUrl }, { systemPrompt, userPrompt }) {
  const root = baseUrl || 'https://api.openai.com/v1';
  const url = `${root}/chat/completions`;

  const body = {
    model,
    temperature: 0.35,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
  };

  let response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  // Fallback for OpenAI-compatible servers that don't support response_format
  if (response.status === 400) {
    const errText = await response.text().catch(() => '');
    if (errText.toLowerCase().includes('response_format')) {
      delete body.response_format;
      response = await fetchWithTimeout(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } else {
      throw mapHttpError(response.status, errText);
    }
  }

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw mapHttpError(response.status, errBody);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

export async function generateStructuredJson({ systemPrompt, userPrompt, schema }) {
  const aiConfig = ensureConfigured();

  let rawText;
  if (aiConfig.provider === 'gemini') {
    rawText = await callGemini(aiConfig, { systemPrompt, userPrompt });
  } else if (aiConfig.provider === 'openai') {
    rawText = await callOpenAiCompatible(aiConfig, { systemPrompt, userPrompt });
  } else {
    throw new AiServiceError(`Unsupported AI_PROVIDER "${aiConfig.provider}". Use "gemini" or "openai".`, {
      code: 'AI_UNSUPPORTED_PROVIDER',
      status: 503,
    });
  }

  const parsed = extractJsonText(rawText);
  if (!schema) return parsed;

  const validated = schema.safeParse(parsed);
  if (!validated.success) {
    throw new AiServiceError('AI response did not match the expected structure. Please try again.', {
      code: 'AI_SCHEMA_MISMATCH',
      status: 502,
    });
  }
  return validated.data;
}

export async function testAiConnection() {
  const aiConfig = ensureConfigured();
  const result = await generateStructuredJson({
    systemPrompt: 'Respond with valid JSON only.',
    userPrompt: 'Return {"ok": true, "message": "AI connection successful"}',
  });
  return {
    connected: Boolean(result?.ok),
    provider: aiConfig.provider,
    model: aiConfig.model,
  };
}

export async function listAvailableModels() {
  const aiConfig = ensureConfigured();

  if (aiConfig.provider === 'gemini') {
    const root = resolveGeminiBaseUrl(aiConfig.baseUrl);
    const response = await fetchWithTimeout(`${root}/models`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': aiConfig.apiKey,
      },
    }, 15000);

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw mapHttpError(response.status, errBody);
    }

    const data = await response.json();
    const models = Array.isArray(data?.models)
      ? data.models
          .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map((m) => normalizeGeminiModel(m.name))
          .filter(Boolean)
      : [];

    return {
      provider: aiConfig.provider,
      configuredModel: normalizeGeminiModel(aiConfig.model),
      models,
    };
  }

  if (aiConfig.provider === 'openai') {
    const root = aiConfig.baseUrl || 'https://api.openai.com/v1';
    const response = await fetchWithTimeout(`${root}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${aiConfig.apiKey}`,
      },
    }, 15000);

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      throw mapHttpError(response.status, errBody);
    }

    const data = await response.json();
    const models = Array.isArray(data?.data) ? data.data.map((m) => m.id).filter(Boolean) : [];
    return {
      provider: aiConfig.provider,
      configuredModel: aiConfig.model,
      models,
    };
  }

  throw new AiServiceError(`Unsupported AI_PROVIDER "${aiConfig.provider}".`, {
    code: 'AI_UNSUPPORTED_PROVIDER',
    status: 503,
  });
}
