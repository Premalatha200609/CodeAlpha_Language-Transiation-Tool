export interface SpeechSupportResult {
  supported: boolean;
  reason?: string;
}

export function checkSpeechSupport(): SpeechSupportResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return {
      supported: false,
      reason: 'Text-to-speech is not supported in this browser.',
    };
  }
  return { supported: true };
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  bcp47Lang: string,
  callbacks: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): void {
  const support = checkSpeechSupport();
  if (!support.supported) {
    callbacks.onError?.(support.reason ?? 'Text-to-speech is unavailable.');
    return;
  }

  const trimmed = text.trim();
  if (!trimmed) {
    callbacks.onError?.('There is no text to read aloud.');
    return;
  }

  try {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = bcp47Lang;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const langLower = bcp47Lang.toLowerCase();
      const shortPrefix = langLower.split('-')[0];
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === langLower) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(`${shortPrefix}-`)) ??
        voices.find((v) => v.lang.toLowerCase() === shortPrefix);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    }

    utterance.onstart = () => {
      callbacks.onStart?.();
    };
    utterance.onend = () => {
      callbacks.onEnd?.();
    };
    utterance.onerror = (event) => {
      if (event.error === 'interrupted' || event.error === 'canceled') {
        callbacks.onEnd?.();
        return;
      }
      callbacks.onError?.(
        'Audio playback could not be started for this language on your current device.'
      );
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks.onError?.('Text-to-speech is unavailable in this browser environment.');
  }
}
