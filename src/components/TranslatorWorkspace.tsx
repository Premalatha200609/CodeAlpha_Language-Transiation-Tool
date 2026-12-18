import type { RefObject } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { getLanguageByCode } from '../data/languages';

interface TranslatorWorkspaceProps {
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  detectedLanguage: string | null;
  isLoading: boolean;
  error: string | null;
  copied: boolean;
  isSpeakingSource: boolean;
  isSpeakingTarget: boolean;
  speechMessage: string | null;
  maxCharacters: number;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSourceTextChange: (value: string) => void;
  onTranslate: () => void;
  onClear: () => void;
  onCopy: () => void;
  onSpeakSource: () => void;
  onSpeakTarget: () => void;
  onDismissError: () => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function TranslatorWorkspace({
  sourceText,
  translatedText,
  sourceLang,
  targetLang,
  detectedLanguage,
  isLoading,
  error,
  copied,
  isSpeakingSource,
  isSpeakingTarget,
  speechMessage,
  maxCharacters,
  textareaRef,
  onSourceTextChange,
  onTranslate,
  onClear,
  onCopy,
  onSpeakSource,
  onSpeakTarget,
  onDismissError,
}: TranslatorWorkspaceProps) {
  const sourceInfo = getLanguageByCode(sourceLang);
  const targetInfo = getLanguageByCode(targetLang);
  const charCount = sourceText.length;
  const wordCount = countWords(sourceText);
  const outputWordCount = countWords(translatedText);
  const isNearLimit = charCount > maxCharacters * 0.9;
  const isOverLimit = charCount > maxCharacters;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onTranslate();
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-800 dark:border-red-800/70 dark:bg-red-950/50 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error message"
            className="rounded-md p-1 text-red-600 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-900/60 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
        {/* Source Text Panel */}
        <section
          aria-label="Source text input"
          className="flex flex-col rounded-2xl border border-indigo-100 bg-white shadow-xs transition-colors duration-150 focus-within:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:focus-within:border-indigo-500/70"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {sourceInfo?.name ?? 'Auto Detect'}
              </span>
              {sourceLang === 'auto' && detectedLanguage && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="truncate text-indigo-700 dark:text-indigo-400">
                    Detected: {detectedLanguage}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {sourceText.trim() && sourceLang !== 'auto' && (
                <button
                  type="button"
                  onClick={onSpeakSource}
                  aria-label={isSpeakingSource ? 'Stop listening to source text' : 'Listen to source text'}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  {isSpeakingSource ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onClear}
                disabled={!sourceText && !translatedText && !error}
                aria-label="Clear text"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Text</span>
              </button>
            </div>
          </div>

          <div className="flex-1 p-5">
            <label htmlFor="source-text-input" className="sr-only">
              Enter text to translate
            </label>
            <textarea
              ref={textareaRef}
              id="source-text-input"
              value={sourceText}
              onChange={(e) => onSourceTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              dir={sourceInfo?.dir ?? 'ltr'}
              placeholder="Enter text to translate..."
              rows={9}
              className="h-full min-h-[240px] w-full resize-y bg-transparent text-base leading-relaxed text-slate-900 placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span
                className={
                  isOverLimit
                    ? 'font-semibold text-red-600 dark:text-red-400'
                    : isNearLimit
                      ? 'text-amber-600 dark:text-amber-400'
                      : ''
                }
              >
                {charCount.toLocaleString()} / {maxCharacters.toLocaleString()} chars
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>{wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'}</span>
            </div>
            <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
              Press Ctrl + Enter to translate
            </span>
          </div>
        </section>

        {/* Translated Output Panel */}
        <section
          aria-label="Translated text output"
          className="flex flex-col rounded-2xl border border-indigo-100 bg-indigo-50/35 shadow-xs dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="flex items-center justify-between gap-3 border-b border-indigo-100/80 px-5 py-3.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {targetInfo?.name ?? 'Translation'}
              </span>
              {targetInfo?.nativeName && targetInfo.nativeName !== targetInfo.name && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="truncate text-slate-500 dark:text-slate-400">
                    {targetInfo.nativeName}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onSpeakTarget}
                disabled={!translatedText.trim() || isLoading}
                aria-label={isSpeakingTarget ? 'Stop listening to translation' : 'Listen to translation'}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 hover:bg-white hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-indigo-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {isSpeakingTarget ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listen</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onCopy}
                disabled={!translatedText.trim() || isLoading}
                aria-label="Copy translation"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-700 hover:bg-white hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-indigo-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Translation</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 p-5">
            {isLoading && !translatedText ? (
              <div
                aria-live="polite"
                className="flex h-full min-h-[240px] flex-col justify-center gap-4"
              >
                <div className="flex items-center gap-2.5 text-sm font-medium text-indigo-700 dark:text-indigo-300">
                  <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" />
                  <span>Translating into {targetInfo?.name ?? 'target language'}...</span>
                </div>
                <div className="space-y-2.5">
                  <div className="h-4 w-11/12 animate-pulse rounded-md bg-indigo-100/90 dark:bg-slate-800" />
                  <div className="h-4 w-4/5 animate-pulse rounded-md bg-indigo-100/80 dark:bg-slate-800/80" />
                  <div className="h-4 w-2/3 animate-pulse rounded-md bg-indigo-100/60 dark:bg-slate-800/60" />
                </div>
              </div>
            ) : translatedText ? (
              <div
                aria-live="polite"
                dir={targetInfo?.dir ?? 'ltr'}
                className="min-h-[240px] whitespace-pre-wrap break-words text-base leading-relaxed text-slate-900 dark:text-slate-100"
              >
                {translatedText}
              </div>
            ) : (
              <div className="flex h-full min-h-[240px] items-center justify-center text-center">
                <p className="max-w-xs text-sm leading-relaxed text-slate-400 dark:text-slate-500">
                  Your translated text will appear here once you choose a target language and click Translate.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-100/80 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span>{translatedText.length.toLocaleString()} chars</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>{outputWordCount.toLocaleString()} {outputWordCount === 1 ? 'word' : 'words'}</span>
            </div>
            {speechMessage && (
              <span className="text-xs text-indigo-700 dark:text-indigo-400">{speechMessage}</span>
            )}
          </div>
        </section>
      </div>

      {/* Primary Translate Action Row */}
      <div className="flex flex-col items-stretch justify-between gap-3 pt-1 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Preserves original meaning, tone, grammar, and paragraph formatting across 27 languages.
        </p>
        <button
          type="button"
          onClick={onTranslate}
          disabled={isLoading || isOverLimit}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Translating...</span>
            </>
          ) : (
            <span>Translate</span>
          )}
        </button>
      </div>
    </div>
  );
}
