import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { getLanguageByCode } from './src/data/languages.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_CHARACTERS = 15000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface GeminiTranslationResult {
  translatedText: string;
  detectedLanguage: string;
  detectedLanguageCode: string;
}

function parseGeminiError(error: unknown): { status: number; message: string } {
  const statusFromErr =
    typeof error === 'object' && error !== null
      ? ((error as { statusCode?: number; status?: number }).statusCode ??
        (error as { statusCode?: number; status?: number }).status)
      : undefined;

  const rawMessage =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Translation failed.';
  const upper = rawMessage.toUpperCase();

  if (
    statusFromErr === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('403')
  ) {
    return {
      status: 403,
      message: 'API authentication failed. Please check the GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (statusFromErr === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429')) {
    return {
      status: 429,
      message: 'Translation rate limit reached. Please wait a moment and try again.',
    };
  }
  if (statusFromErr === 404 || upper.includes('NOT_FOUND') || upper.includes('404')) {
    return {
      status: 404,
      message: 'The translation model endpoint could not be reached. Please try again shortly.',
    };
  }
  if (upper.includes('TIMEOUT') || upper.includes('ECONNRESET') || upper.includes('FETCH')) {
    return {
      status: 503,
      message: 'Temporary network interruption while contacting the translation service. Please retry.',
    };
  }
  return {
    status: 500,
    message: 'Unable to complete translation right now. Please try again.',
  };
}

function isTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toUpperCase() : '';
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

function buildPromptConfig(
  text: string,
  sourceName: string,
  isAutoDetect: boolean,
  targetName: string
) {
  if (isAutoDetect) {
    return {
      systemInstruction:
        'You are an expert native-level multilingual translator. First, identify the language of the input text and output strictly <<<SOURCE:DetectedInputLanguage|isoCode>>> (e.g., if the input is Telugu output <<<SOURCE:Telugu|te>>>; if French output <<<SOURCE:French|fr>>>). Immediately after >>> output ONLY the accurate translation in the authentic script of the target language. Never mix scripts. Preserve meaning, tone, grammar, and formatting.',
      prompt: `Identify the input language of the text below and translate the text into ${targetName}:\n\n${text}`,
    };
  }

  return {
    systemInstruction:
      'You are an expert native-level multilingual translator. Write strictly in the authentic script and standard orthography of the target language, never mixing characters from other scripts. Preserve exact meaning, idioms, tone, grammar, and line breaks. Output ONLY the translated text with no commentary or notes.',
    prompt: `Translate from ${sourceName} into ${targetName}:\n\n${text}`,
  };
}

function parseAutoDetectPrefix(raw: string): {
  detectedLanguage: string;
  detectedLanguageCode: string;
  translatedText: string;
} {
  const match = raw.match(/^\s*<<<(?:SOURCE|LANG):([^|>]+)\|([^>]+)>>>\s*\n?([\s\S]*)$/);
  if (match) {
    return {
      detectedLanguage: match[1].trim() || 'Detected',
      detectedLanguageCode: match[2].trim().toLowerCase() || 'auto',
      translatedText: match[3].trimStart(),
    };
  }
  return {
    detectedLanguage: 'Detected',
    detectedLanguageCode: 'auto',
    translatedText: raw.trim(),
  };
}

async function callGeminiWithRetry(
  text: string,
  sourceName: string,
  sourceCode: string,
  isAutoDetect: boolean,
  targetName: string
): Promise<GeminiTranslationResult> {
  const { systemInstruction, prompt } = buildPromptConfig(
    text,
    sourceName,
    isAutoDetect,
    targetName
  );

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const rawOutput = interaction.output_text ?? '';
      if (!rawOutput.trim()) {
        throw new Error('Empty response received from translation model.');
      }

      if (isAutoDetect) {
        const parsed = parseAutoDetectPrefix(rawOutput);
        if (!parsed.translatedText.trim()) {
          throw new Error('Translation output was missing.');
        }
        return parsed;
      }

      return {
        translatedText: rawOutput.trim(),
        detectedLanguage: sourceName,
        detectedLanguageCode: sourceCode,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

function validateTranslateRequest(body: unknown) {
  const payload = (body ?? {}) as {
    text?: unknown;
    sourceLang?: unknown;
    targetLang?: unknown;
  };

  const text = typeof payload.text === 'string' ? payload.text : '';
  const trimmedText = text.trim();
  const sourceLang = typeof payload.sourceLang === 'string' ? payload.sourceLang.trim() : 'auto';
  const targetLang = typeof payload.targetLang === 'string' ? payload.targetLang.trim() : '';

  if (!trimmedText) {
    return {
      ok: false as const,
      errorStatus: 400,
      errorMessage: 'Please enter some text to translate.',
    };
  }

  if (text.length > MAX_CHARACTERS) {
    return {
      ok: false as const,
      errorStatus: 400,
      errorMessage: `Text exceeds the ${MAX_CHARACTERS.toLocaleString()} character limit. Please shorten your input.`,
    };
  }

  if (!targetLang || targetLang === 'auto') {
    return {
      ok: false as const,
      errorStatus: 400,
      errorMessage: 'Please choose a valid target language.',
    };
  }

  const targetInfo = getLanguageByCode(targetLang);
  if (!targetInfo) {
    return {
      ok: false as const,
      errorStatus: 400,
      errorMessage: 'Unsupported target language selected.',
    };
  }

  const isAutoDetect = sourceLang === 'auto' || !sourceLang;
  const sourceInfo = getLanguageByCode(sourceLang);
  if (!isAutoDetect && !sourceInfo) {
    return {
      ok: false as const,
      errorStatus: 400,
      errorMessage: 'Unsupported source language selected.',
    };
  }

  return {
    ok: true as const,
    text,
    sourceLang,
    targetLang,
    isAutoDetect,
    sourceInfo,
    targetInfo,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/translate', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'Gemini API key is not configured on the server. Please configure it in Settings > Secrets.',
        });
        return;
      }

      const validated = validateTranslateRequest(req.body);
      if (!validated.ok) {
        res.status(validated.errorStatus).json({ error: validated.errorMessage });
        return;
      }

      const sourceName = validated.sourceInfo?.name ?? 'Auto Detect';
      const sourceCode = validated.sourceInfo?.code ?? 'auto';
      const result = await callGeminiWithRetry(
        validated.text,
        sourceName,
        sourceCode,
        validated.isAutoDetect,
        validated.targetInfo.name
      );

      res.json({
        translatedText: result.translatedText,
        detectedLanguage: validated.isAutoDetect ? result.detectedLanguage : validated.sourceInfo!.name,
        detectedLanguageCode: validated.isAutoDetect
          ? result.detectedLanguageCode
          : validated.sourceInfo!.code,
        sourceLang: validated.sourceLang,
        targetLang: validated.targetLang,
      });
    } catch (error) {
      console.error('Translation error:', error);
      const { status, message } = parseGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/translate/stream', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'Gemini API key is not configured on the server. Please configure it in Settings > Secrets.',
      });
      return;
    }

    const validated = validateTranslateRequest(req.body);
    if (!validated.ok) {
      res.status(validated.errorStatus).json({ error: validated.errorMessage });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    try {
      const sourceName = validated.sourceInfo?.name ?? 'Auto Detect';
      const sourceCode = validated.sourceInfo?.code ?? 'auto';
      const { systemInstruction, prompt } = buildPromptConfig(
        validated.text,
        sourceName,
        validated.isAutoDetect,
        validated.targetInfo.name
      );

      if (!validated.isAutoDetect) {
        sendEvent('meta', {
          detectedLanguage: sourceName,
          detectedLanguageCode: sourceCode,
        });
      }

      const stream = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        stream: true,
        store: false,
      });

      let fullOutput = '';
      let headerResolved = !validated.isAutoDetect;
      let buffer = '';
      let detectedLanguage = sourceName;
      let detectedLanguageCode = sourceCode;

      for await (const event of stream) {
        if (res.closed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          const chunk = event.delta.text;
          if (headerResolved) {
            fullOutput += chunk;
            sendEvent('delta', { text: chunk });
            continue;
          }

          buffer += chunk;
          const endIdx = buffer.indexOf('>>>');
          if (endIdx !== -1) {
            const parsed = parseAutoDetectPrefix(buffer);
            detectedLanguage = parsed.detectedLanguage;
            detectedLanguageCode = parsed.detectedLanguageCode;
            headerResolved = true;
            sendEvent('meta', { detectedLanguage, detectedLanguageCode });
            if (parsed.translatedText) {
              fullOutput += parsed.translatedText;
              sendEvent('delta', { text: parsed.translatedText });
            }
            buffer = '';
          } else if (
            buffer.length > 64 &&
            !buffer.trimStart().startsWith('<<<SOURCE:') &&
            !buffer.trimStart().startsWith('<<<LANG:')
          ) {
            headerResolved = true;
            detectedLanguage = 'Detected';
            detectedLanguageCode = 'auto';
            sendEvent('meta', { detectedLanguage, detectedLanguageCode });
            fullOutput += buffer;
            sendEvent('delta', { text: buffer });
            buffer = '';
          }
        }
      }

      if (!headerResolved && buffer) {
        const parsed = parseAutoDetectPrefix(buffer);
        detectedLanguage = parsed.detectedLanguage;
        detectedLanguageCode = parsed.detectedLanguageCode;
        sendEvent('meta', { detectedLanguage, detectedLanguageCode });
        if (parsed.translatedText) {
          fullOutput += parsed.translatedText;
          sendEvent('delta', { text: parsed.translatedText });
        }
      }

      const finalTranslation = fullOutput.trim();
      if (!finalTranslation) {
        sendEvent('error', { error: 'No translation was returned. Please try again.' });
      } else {
        sendEvent('done', {
          translatedText: finalTranslation,
          detectedLanguage,
          detectedLanguageCode,
        });
      }
      res.end();
    } catch (error) {
      console.error('Streaming translation error:', error);
      const { message } = parseGeminiError(error);
      sendEvent('error', { error: message });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartTranslate server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
