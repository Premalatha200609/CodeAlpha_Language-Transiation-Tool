import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Header } from './components/Header';
import { LanguageControls } from './components/LanguageControls';
import { SamplePhrases } from './components/SamplePhrases';
import { SessionHistory } from './components/SessionHistory';
import { SupportedLanguagesGrid } from './components/SupportedLanguagesGrid';
import { TranslatorWorkspace } from './components/TranslatorWorkspace';
import { getLanguageByCode, resolveLanguageCodeByName } from './data/languages';
import type { HistoryItem, TranslationResponse } from './types/translation';
import { speakText, stopSpeaking } from './utils/speech';

const MAX_CHARACTERS = 15000;
const SESSION_HISTORY_KEY = 'smarttranslate_session_history';
const THEME_STORAGE_KEY = 'smarttranslate_theme';

type ThemeMode = 'dark' | 'light';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function loadSessionHistory(): HistoryItem[] {
  try {
    const raw = sessionStorage.getItem(SESSION_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('te');
  const [sourceText, setSourceText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [detectedLanguageCode, setDetectedLanguageCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isSpeakingSource, setIsSpeakingSource] = useState<boolean>(false);
  const [isSpeakingTarget, setIsSpeakingTarget] = useState<boolean>(false);
  const [speechMessage, setSpeechMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadSessionHistory());
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const resolvedAutoCode =
    detectedLanguageCode || (detectedLanguage ? resolveLanguageCodeByName(detectedLanguage) : undefined);

  const canSwap =
    sourceLang !== 'auto' ||
    Boolean(resolvedAutoCode && getLanguageByCode(resolvedAutoCode) && resolvedAutoCode !== targetLang);

  const performTranslation = async (
    textToTranslate: string,
    srcLang: string,
    tgtLang: string
  ) => {
    const trimmed = textToTranslate.trim();
    if (!trimmed) {
      setError('Please enter text to translate before clicking Translate.');
      textareaRef.current?.focus();
      return;
    }

    if (textToTranslate.length > MAX_CHARACTERS) {
      setError(
        `Input exceeds ${MAX_CHARACTERS.toLocaleString()} characters. Please shorten your text.`
      );
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    stopSpeaking();
    setIsSpeakingSource(false);
    setIsSpeakingTarget(false);
    setSpeechMessage(null);
    setError(null);
    setCopied(false);
    setTranslatedText('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/translate/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToTranslate,
          sourceLang: srcLang,
          targetLang: tgtLang,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || contentType.includes('application/json')) {
        const payload = (await response.json()) as Partial<TranslationResponse> & { error?: string };
        throw new Error(payload.error || 'Translation request failed. Please try again.');
      }

      if (!response.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';
      let assembledText = '';
      let nextDetectedName: string | null = null;
      let nextDetectedCode: string | null = null;
      let streamError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const rawEvents = sseBuffer.split('\n\n');
        sseBuffer = rawEvents.pop() ?? '';

        for (const rawEvent of rawEvents) {
          if (!rawEvent.trim()) continue;
          let eventType = 'message';
          let dataLine = '';
          for (const line of rawEvent.split('\n')) {
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLine += line.slice(5).trim();
            }
          }
          if (!dataLine) continue;

          const parsed = JSON.parse(dataLine) as {
            text?: string;
            translatedText?: string;
            detectedLanguage?: string;
            detectedLanguageCode?: string;
            error?: string;
          };

          if (eventType === 'meta') {
            nextDetectedName = parsed.detectedLanguage ?? null;
            nextDetectedCode = parsed.detectedLanguageCode ?? null;
            setDetectedLanguage(nextDetectedName);
            setDetectedLanguageCode(nextDetectedCode);
          } else if (eventType === 'delta' && parsed.text) {
            assembledText += parsed.text;
            setTranslatedText(assembledText);
          } else if (eventType === 'done') {
            if (parsed.translatedText) {
              assembledText = parsed.translatedText;
              setTranslatedText(assembledText);
            }
            if (parsed.detectedLanguage) {
              nextDetectedName = parsed.detectedLanguage;
              setDetectedLanguage(nextDetectedName);
            }
            if (parsed.detectedLanguageCode) {
              nextDetectedCode = parsed.detectedLanguageCode;
              setDetectedLanguageCode(nextDetectedCode);
            }
          } else if (eventType === 'error') {
            streamError = parsed.error || 'Translation request failed. Please try again.';
          }
        }
      }

      if (streamError) {
        throw new Error(streamError);
      }

      const finalOutput = assembledText.trim();
      if (!finalOutput) {
        throw new Error('No translation was returned. Please try again.');
      }

      const newItem: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        sourceText: textToTranslate,
        translatedText: finalOutput,
        sourceLang: srcLang,
        targetLang: tgtLang,
        detectedLanguage: nextDetectedName ?? undefined,
        timestamp: Date.now(),
      };

      setHistory((prev) => [newItem, ...prev].slice(0, 25));
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while connecting to the translation service.';
      setError(message);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    }
  };

  const handleTranslate = () => {
    void performTranslation(sourceText, sourceLang, targetLang);
  };

  const handleSourceChange = (code: string) => {
    if (code === targetLang && code !== 'auto') {
      setTargetLang(sourceLang === 'auto' ? (code === 'en' ? 'te' : 'en') : sourceLang);
    }
    setSourceLang(code);
    setDetectedLanguage(null);
    setDetectedLanguageCode(null);
    setError(null);
  };

  const handleTargetChange = (code: string) => {
    if (code === sourceLang) {
      setSourceLang(targetLang);
    }
    setTargetLang(code);
    setError(null);
  };

  const handleSwapLanguages = () => {
    stopSpeaking();
    setIsSpeakingSource(false);
    setIsSpeakingTarget(false);
    setSpeechMessage(null);
    setError(null);

    if (sourceLang !== 'auto') {
      const prevSource = sourceLang;
      const prevTarget = targetLang;
      setSourceLang(prevTarget);
      setTargetLang(prevSource);

      if (translatedText.trim()) {
        const prevSourceText = sourceText;
        setSourceText(translatedText);
        setTranslatedText(prevSourceText);
      }
      setDetectedLanguage(null);
      setDetectedLanguageCode(null);
      return;
    }

    if (resolvedAutoCode && getLanguageByCode(resolvedAutoCode) && resolvedAutoCode !== targetLang) {
      const prevTarget = targetLang;
      setSourceLang(prevTarget);
      setTargetLang(resolvedAutoCode);

      if (translatedText.trim()) {
        const prevSourceText = sourceText;
        setSourceText(translatedText);
        setTranslatedText(prevSourceText);
      }
      setDetectedLanguage(null);
      setDetectedLanguageCode(null);
    }
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
    stopSpeaking();
    setIsSpeakingSource(false);
    setIsSpeakingTarget(false);
    setSpeechMessage(null);
    setSourceText('');
    setTranslatedText('');
    setDetectedLanguage(null);
    setDetectedLanguageCode(null);
    setError(null);
    setCopied(false);
    textareaRef.current?.focus();
  };

  const handleCopy = async () => {
    if (!translatedText.trim()) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Unable to access clipboard. Please copy the translation manually.');
    }
  };

  const handleSpeakSource = () => {
    if (isSpeakingSource) {
      stopSpeaking();
      setIsSpeakingSource(false);
      return;
    }

    const lang = getLanguageByCode(sourceLang);
    setSpeechMessage(null);
    speakText(sourceText, lang?.speechLang ?? 'en-US', {
      onStart: () => {
        setIsSpeakingTarget(false);
        setIsSpeakingSource(true);
      },
      onEnd: () => setIsSpeakingSource(false),
      onError: (msg) => {
        setIsSpeakingSource(false);
        setSpeechMessage(msg);
      },
    });
  };

  const handleSpeakTarget = () => {
    if (isSpeakingTarget) {
      stopSpeaking();
      setIsSpeakingTarget(false);
      return;
    }

    const lang = getLanguageByCode(targetLang);
    setSpeechMessage(null);
    speakText(translatedText, lang?.speechLang ?? 'en-US', {
      onStart: () => {
        setIsSpeakingSource(false);
        setIsSpeakingTarget(true);
      },
      onEnd: () => setIsSpeakingTarget(false),
      onError: (msg) => {
        setIsSpeakingTarget(false);
        setSpeechMessage(msg);
      },
    });
  };

  const handleSelectSample = (sample: {
    sourceLang: string;
    targetLang: string;
    text: string;
  }) => {
    stopSpeaking();
    setIsSpeakingSource(false);
    setIsSpeakingTarget(false);
    setSpeechMessage(null);
    setSourceLang(sample.sourceLang);
    setTargetLang(sample.targetLang);
    setSourceText(sample.text);
    setTranslatedText('');
    setDetectedLanguage(null);
    setDetectedLanguageCode(null);
    setError(null);
    document.getElementById('translator')?.scrollIntoView({ behavior: 'smooth' });
    void performTranslation(sample.text, sample.sourceLang, sample.targetLang);
  };

  const handleRestoreHistory = (item: HistoryItem) => {
    stopSpeaking();
    setIsSpeakingSource(false);
    setIsSpeakingTarget(false);
    setSpeechMessage(null);
    setSourceLang(item.sourceLang);
    setTargetLang(item.targetLang);
    setSourceText(item.sourceText);
    setTranslatedText(item.translatedText);
    setDetectedLanguage(item.detectedLanguage ?? null);
    setDetectedLanguageCode(null);
    setError(null);
    document.getElementById('translator')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleRemoveHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleSelectTargetFromGrid = (code: string) => {
    if (code === sourceLang) {
      setSourceLang('auto');
    }
    setTargetLang(code);
    setError(null);
    document.getElementById('translator')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f8faff] text-slate-900 transition-colors duration-200 dark:bg-[#090d16] dark:text-slate-100">
      <Header onNewTranslation={handleClear} />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Hero Title & Primary Translator Card */}
        <section id="translator" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                SmartTranslate – AI Language Translation Tool
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
                Translate sentences, paragraphs, and long-form writing across Indian and global
                languages with context-aware accuracy, natural tone preservation, and instant speech playback.
              </p>
            </div>

            <div
              role="group"
              aria-label="Color theme"
              className="inline-flex items-center gap-1 self-start rounded-xl border border-indigo-100 bg-white p-1 shadow-xs sm:self-end dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  theme === 'light'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  theme === 'dark'
                    ? 'bg-indigo-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <LanguageControls
              sourceLang={sourceLang}
              targetLang={targetLang}
              canSwap={canSwap}
              onSourceChange={handleSourceChange}
              onTargetChange={handleTargetChange}
              onSwap={handleSwapLanguages}
            />

            <TranslatorWorkspace
              sourceText={sourceText}
              translatedText={translatedText}
              sourceLang={sourceLang}
              targetLang={targetLang}
              detectedLanguage={detectedLanguage}
              isLoading={isLoading}
              error={error}
              copied={copied}
              isSpeakingSource={isSpeakingSource}
              isSpeakingTarget={isSpeakingTarget}
              speechMessage={speechMessage}
              maxCharacters={MAX_CHARACTERS}
              textareaRef={textareaRef}
              onSourceTextChange={(value) => {
                setSourceText(value);
                if (error) setError(null);
              }}
              onTranslate={handleTranslate}
              onClear={handleClear}
              onCopy={() => void handleCopy()}
              onSpeakSource={handleSpeakSource}
              onSpeakTarget={handleSpeakTarget}
              onDismissError={() => setError(null)}
            />
          </div>
        </section>

        <SamplePhrases onSelectSample={handleSelectSample} />

        <SessionHistory
          items={history}
          onRestore={handleRestoreHistory}
          onRemoveItem={handleRemoveHistoryItem}
          onClearHistory={handleClearHistory}
        />

        <SupportedLanguagesGrid
          targetLang={targetLang}
          onSelectTargetLanguage={handleSelectTargetFromGrid}
        />
      </main>

      <footer className="border-t border-indigo-100 bg-white py-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <span>SmartTranslate – AI Language Translation Tool</span>
          <span>Session-based translation workspace · 27 supported languages</span>
        </div>
      </footer>
    </div>
  );
}
