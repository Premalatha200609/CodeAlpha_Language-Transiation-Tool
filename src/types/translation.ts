export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechLang: string;
  dir?: 'ltr' | 'rtl';
}

export interface TranslationRequest {
  text: string;
  sourceLang: string;
  targetLang: string;
}

export interface TranslationResponse {
  translatedText: string;
  detectedLanguage: string;
  detectedLanguageCode: string;
  sourceLang: string;
  targetLang: string;
}

export interface HistoryItem {
  id: string;
  sourceText: string;
  translatedText: string;
  sourceLang: string;
  targetLang: string;
  detectedLanguage?: string;
  timestamp: number;
}
