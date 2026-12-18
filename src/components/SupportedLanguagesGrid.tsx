import { SUPPORTED_LANGUAGES } from '../data/languages';

interface SupportedLanguagesGridProps {
  targetLang: string;
  onSelectTargetLanguage: (code: string) => void;
}

export function SupportedLanguagesGrid({
  targetLang,
  onSelectTargetLanguage,
}: SupportedLanguagesGridProps) {
  return (
    <section
      id="languages"
      className="rounded-2xl border border-indigo-100 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Supported Languages
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Select any language below to set it as your active translation target.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {SUPPORTED_LANGUAGES.length} languages available
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isSelected = lang.code === targetLang;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onSelectTargetLanguage(lang.code)}
              className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/80 text-indigo-950 dark:border-indigo-400 dark:bg-indigo-950/70 dark:text-indigo-100'
                  : 'border-slate-200/80 bg-slate-50/40 text-slate-800 hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-slate-800'
              }`}
            >
              <span className="w-full truncate text-xs font-semibold">{lang.name}</span>
              <span className="mt-0.5 w-full truncate text-xs text-slate-500 dark:text-slate-400">
                {lang.nativeName}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
