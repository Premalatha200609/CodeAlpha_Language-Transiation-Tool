interface SamplePreset {
  id: string;
  label: string;
  sourceLang: string;
  targetLang: string;
  text: string;
}

const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'en-te',
    label: 'English → Telugu',
    sourceLang: 'en',
    targetLang: 'te',
    text: 'Good morning! Please let me know when you arrive so we can start our meeting on time.',
  },
  {
    id: 'te-en',
    label: 'Telugu → English',
    sourceLang: 'te',
    targetLang: 'en',
    text: 'ఈ రోజు వాతావరణం చాలా ఆహ్లాదకరంగా ఉంది. సాయంత్రం మనం అందరం కలిసి భోజనానికి వెళ్దామా?',
  },
  {
    id: 'en-hi',
    label: 'English → Hindi',
    sourceLang: 'en',
    targetLang: 'hi',
    text: 'Learning a new language opens doors to deeper cultural understanding and meaningful conversations.',
  },
  {
    id: 'fr-en',
    label: 'Auto Detect → English',
    sourceLang: 'auto',
    targetLang: 'en',
    text: "La technologie prend tout son sens lorsqu'elle rapproche les personnes au-delà des frontières linguistiques.",
  },
  {
    id: 'en-ja',
    label: 'English → Japanese',
    sourceLang: 'en',
    targetLang: 'ja',
    text: 'Thank you very much for your patience and thoughtful feedback on the project proposal.',
  },
];

interface SamplePhrasesProps {
  onSelectSample: (sample: SamplePreset) => void;
}

export function SamplePhrases({ onSelectSample }: SamplePhrasesProps) {
  return (
    <section
      id="samples"
      className="rounded-2xl border border-indigo-100 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Quick Samples
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Load a sample sentence to test translation accuracy and language detection immediately.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SAMPLE_PRESETS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelectSample(sample)}
            className="rounded-lg border border-indigo-100 bg-indigo-50/50 px-3.5 py-2 text-xs font-medium text-indigo-800 transition-colors duration-150 hover:border-indigo-300 hover:bg-indigo-100/80 dark:border-slate-700 dark:bg-slate-800/80 dark:text-indigo-200 dark:hover:border-indigo-500/60 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {sample.label}
          </button>
        ))}
      </div>
    </section>
  );
}
