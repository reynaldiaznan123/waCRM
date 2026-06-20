/**
 * AI Engine — Kilo Gateway Integration (Enhanced)
 * 
 * Features:
 * - Retry logic with exponential backoff
 * - Robust JSON parsing (handles markdown wrapping, partial JSON)
 * - Non-Latin character sanitization for data fields
 * - Token usage logging
 */

const PRIMARY_BASE_URL = process.env.PRIMARY_BASE_URL || process.env.KILO_BASE_URL || 'https://api.kilo.ai/api/gateway';
const PRIMARY_API_KEY = process.env.PRIMARY_API_KEY || process.env.KILO_API_KEY || '';
const PRIMARY_MODEL = process.env.PRIMARY_MODEL || process.env.KILO_MODEL || 'kilo-auto/free';

// Fallback Provider (Optional)
const FALLBACK_BASE_URL = process.env.FALLBACK_BASE_URL || '';
const FALLBACK_API_KEY = process.env.FALLBACK_API_KEY || '';
const FALLBACK_MODEL = process.env.FALLBACK_MODEL || '';

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1500;

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIAction {
  type: 'update_session' | 'create_lead' | 'send_list' | 'send_buttons' | 'handoff' | 'none';
  data?: Record<string, any>;
}

export interface AIResponse {
  reply: string;
  action: AIAction;
}

/**
 * Sanitize a value by removing non-ASCII characters from technical fields.
 * Preserves standard Latin text, numbers, underscores, and basic punctuation.
 */
function sanitizeValue(val: any): any {
  if (typeof val === 'string') {
    return val.replace(/[^\x00-\x7F]/g, '').trim();
  }
  if (Array.isArray(val)) return val.map(sanitizeValue);
  if (typeof val === 'object' && val !== null) {
    const sanitized: any = {};
    for (const key in val) {
      sanitized[sanitizeValue(key)] = sanitizeValue(val[key]);
    }
    return sanitized;
  }
  return val;
}

/**
 * Extracts JSON from AI response, handling various wrapping formats.
 * Also strips <thought>...</thought> blocks (Gemma thinking mode) before parsing.
 */
function extractJSON(content: string): any {
  let clean = content.trim();

  // Strip <thought>...</thought> blocks (Gemma / Google AI thinking mode)
  clean = clean.replace(/<thought>[\s\S]*?<\/thought>/gi, '').trim();

  // Remove markdown code block wrapping
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?\s*```$/, '').trim();
  }

  // Try direct parse
  try {
    return JSON.parse(clean);
  } catch (e) {
    // Try to find JSON object within the text
    const jsonMatch = clean.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (e2) {
        // Try fixing common issues: trailing commas, single quotes
        let fixed = jsonMatch[0]
          .replace(/,\s*([\]}])/g, '$1')  // Remove trailing commas
          .replace(/'/g, '"');             // Replace single with double quotes
        try {
          return JSON.parse(fixed);
        } catch (e3) {
          console.error('[AI Engine] All JSON parse attempts failed');
          throw new Error('Cannot parse AI response as JSON');
        }
      }
    }
    throw new Error('No JSON object found in AI response');
  }
}



/**
 * Makes a single OpenAI-compatible API call.
 */
async function callProviderAPI(
  baseUrl: string, 
  apiKey: string, 
  model: string, 
  messages: AIMessage[], 
  providerName: string
): Promise<{ data?: any, error?: Error, shouldRetry: boolean }> {
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages,
        temperature: 0.5,
        max_tokens: 1024,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[AI Engine - ${providerName}] API Error (${response.status}):`, errorBody);

      // Tell caller to retry on 5xx or 429
      const shouldRetry = (response.status >= 500 || response.status === 429);
      return { error: new Error(`API ${response.status}: ${errorBody}`), shouldRetry };
    }

    const data = await response.json();
    return { data, shouldRetry: false };
  } catch (err) {
    console.error(`[AI Engine - ${providerName}] Request failed:`, err);
    return { error: err as Error, shouldRetry: true };
  }
}

/**
 * Calls Kilo Gateway (with Fallback to secondary provider) using retry logic and returns a structured response.
 */
export async function generateAIResponse(messages: AIMessage[]): Promise<AIResponse> {
  if (!PRIMARY_API_KEY) {
    console.warn('[AI Engine] Missing PRIMARY_API_KEY. Falling back to default response.');
    return {
      reply: 'Mohon maaf, sistem sedang dalam perbaikan. Silakan hubungi admin kami langsung.',
      action: { type: 'none' }
    };
  }

  let lastError: Error | null = null;
  let useFallback = false;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    // Check if we should switch to fallback after retries exhausted on primary
    if (attempt === MAX_RETRIES && FALLBACK_BASE_URL && FALLBACK_API_KEY && FALLBACK_MODEL) {
      console.log(`[AI Engine] Primary provider failed after retries. Switching to Fallback Provider...`);
      useFallback = true;
    }

    try {
      if (attempt > 0 && !useFallback) {
        console.log(`[AI Engine] Retry attempt ${attempt}/${MAX_RETRIES} on Primary Provider...`);
        await new Promise(r => setTimeout(r, RETRY_DELAY_MS * attempt));
      }

      const baseUrl = useFallback ? FALLBACK_BASE_URL : PRIMARY_BASE_URL;
      const apiKey = useFallback ? FALLBACK_API_KEY : PRIMARY_API_KEY;
      const model = useFallback ? FALLBACK_MODEL : PRIMARY_MODEL;
      const providerName = useFallback ? 'Fallback' : 'Primary';

      const { data, error, shouldRetry } = await callProviderAPI(baseUrl, apiKey, model, messages, providerName);

      if (error) {
        lastError = error;
        if (shouldRetry) {
          // If we are already on fallback, don't keep retrying excessively, just fail.
          if (useFallback) break; 
          continue;
        } else {
          // Non-retriable error (e.g. 401, 400). Break and try fallback if not already on it.
          if (!useFallback && FALLBACK_BASE_URL) {
             console.log(`[AI Engine] Fatal error on Primary Provider. Switching to Fallback Provider immediately...`);
             attempt = MAX_RETRIES - 1; // Force loop to enter fallback block on next iteration
             continue;
          }
          break;
        }
      }

      if (!data) continue;

      const content = data.choices?.[0]?.message?.content;

      // Log token usage
      if (data.usage) {
        console.log(`[AI Engine - ${providerName}] Tokens - prompt: ${data.usage.prompt_tokens}, completion: ${data.usage.completion_tokens}, total: ${data.usage.total_tokens}`);
      }

      if (!content) {
        console.error(`[AI Engine - ${providerName}] Empty response content`);
        lastError = new Error('Empty AI response');
        continue;
      }

      // Parse the structured JSON response
      let parsed: any;
      try {
        parsed = extractJSON(content);
      } catch (e) {
        console.error(`[AI Engine - ${providerName}] JSON parse failed, attempting plaintext wrapper...`);
        if (content.length > 10) {
          parsed = {
            reply: content,
            action: { type: 'none' }
          };
          console.log(`[AI Engine - ${providerName}] Successfully wrapped plain text into JSON format.`);
        } else {
          lastError = e as Error;
          continue;
        }
      }

      // Sanitize action data
      if (parsed.action?.data) {
        parsed.action.data = sanitizeValue(parsed.action.data);
      }

      // Validate required fields
      if (!parsed.reply) {
        parsed.reply = 'Terima kasih atas pesannya. In syaa Allah admin kami akan segera membantu.';
      }
      if (!parsed.action) {
        parsed.action = { type: 'none' };
      }

      return parsed as AIResponse;

    } catch (error) {
      console.error(`[AI Engine] Unhandled request failure:`, error);
      lastError = error as Error;
    }
  }

  // All retries exhausted
  console.error('[AI Engine] All retries exhausted on all providers:', lastError?.message);
  return {
    reply: 'Mohon maaf, terjadi kendala teknis. In syaa Allah akan segera diperbaiki. Silakan coba lagi dalam beberapa saat.',
    action: { type: 'none' }
  };
}
