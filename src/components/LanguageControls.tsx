import { ArrowLeftRight, ChevronDown } from 'lucide-react';
import { AUTO_DETECT_OPTION, SUPPORTED_LANGUAGES } from '../data/languages';

interface LanguageControlsProps {
  sourceLang: string;
  targetLang: string;
  canSwap: boolean;
  onSourceChange: (code: string) => void;
  onTargetChange: (code: string) => void;
  onSwap: () => void;
}

export function LanguageControls({
  sourceLang,
  targetLang,
  canSwap,
  onSourceChange,
  onTargetChange,
  onSwap,
}: LanguageControlsProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
      <div className="relative">
        <label htmlFor="source-language" className="sr-only">
          Source Language
        </label>
        <select
          id="source-language"
          value={sourceLang}
          onChange={(e) => onSourceChange(e.target.value)}
          className="h-11 w-full appearance-none rounded-xl border border-indigo-100 bg-white pl-4 pr-10 text-sm font-medium text-slate-900 shadow-xs transition-colors duration-150 hover:border-indigo-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500/60 dark:focus:border-indigo-400 cursor-pointer"
        >
          <option value={AUTO_DETECT_OPTION.code}>
            {AUTO_DETECT_OPTION.name} — {AUTO_DETECT_OPTION.nativeName}
          </option>
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name} ({lang.nativeName})
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
          aria-hidden="true"
        />
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onSwap}
          disabled={!canSwap}
          title={
            canSwap
              ? 'Swap source and target languages'
              : 'Translate first or choose a specific source language to swap'
          }
          aria-label="Swap source and target languages"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/70 text-indigo-700 transition-all duration-150 hover:bg-indigo-100 hover:border-indigo-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700 dark:hover:border-indigo-500/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <ArrowLeftRight className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative">
        <label htmlFor="target-language" className="sr-only">
          Target Language
        </label>
        <select
          id="target-language"
          value={targetLang}
          onChange={(e) => onTargetChange(e.target.value)}
          className="h-11 w-full appearance-none rounded-xl border border-indigo-100 bg-white pl-4 pr-10 text-sm font-medium text-slate-900 shadow-xs transition-colors duration-150 hover:border-indigo-300 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-500/60 dark:focus:border-indigo-400 cursor-pointer"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name} ({lang.nativeName})
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
