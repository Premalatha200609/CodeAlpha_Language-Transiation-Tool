import { Languages } from 'lucide-react';

interface HeaderProps {
  onNewTranslation: () => void;
}

export function Header({ onNewTranslation }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-indigo-100 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#translator"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-500">
            <Languages className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span>SmartTranslate</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#translator"
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Translator
          </a>
          <a
            href="#samples"
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Quick Samples
          </a>
          <a
            href="#history"
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Session History
          </a>
          <a
            href="#languages"
            className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Supported Languages
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewTranslation}
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/70 dark:hover:border-indigo-400/60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            New Translation
          </button>
        </div>
      </div>
    </header>
  );
}
