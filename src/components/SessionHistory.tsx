import { useState } from 'react';
import { ArrowUpRight, Check, Copy, History, Trash2 } from 'lucide-react';
import { getLanguageByCode } from '../data/languages';
import type { HistoryItem } from '../types/translation';

interface SessionHistoryProps {
  items: HistoryItem[];
  onRestore: (item: HistoryItem) => void;
  onRemoveItem: (id: string) => void;
  onClearHistory: () => void;
}

function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function SessionHistory({
  items,
  onRestore,
  onRemoveItem,
  onClearHistory,
}: SessionHistoryProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyItem = async (item: HistoryItem) => {
    try {
      await navigator.clipboard.writeText(item.translatedText);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 1800);
    } catch {
      // Clipboard fallback ignored silently if browser blocks access
    }
  };

  return (
    <section
      id="history"
      className="rounded-2xl border border-indigo-100 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <History className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Session History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recent translations from your current session ({items.length} saved)
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-800/70 dark:hover:bg-red-950/50 dark:hover:text-red-300 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No translations yet in this session. Completed translations will appear here for quick reuse.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => {
            const sourceLabel =
              item.sourceLang === 'auto' && item.detectedLanguage
                ? `${item.detectedLanguage} (Auto)`
                : getLanguageByCode(item.sourceLang)?.name ?? item.sourceLang;
            const targetLabel =
              getLanguageByCode(item.targetLang)?.name ?? item.targetLang;

            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                      {sourceLabel} → {targetLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatTime(item.timestamp)}</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-4">
                    <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                      {item.sourceText}
                    </p>
                    <p className="line-clamp-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.translatedText}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestore(item)}
                    aria-label="Load translation back into workspace"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50/60 px-2.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Load</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyItem(item)}
                    aria-label="Copy translation from history"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label="Remove item from history"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-800/70 dark:hover:bg-red-950/50 dark:hover:text-red-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
