import type { LanguageOption } from '../types/translation';

export const AUTO_DETECT_OPTION: LanguageOption = {
  code: 'auto',
  name: 'Auto Detect',
  nativeName: 'Detect automatically',
  speechLang: 'en-US',
};

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', speechLang: 'en-US' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', speechLang: 'ml-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechLang: 'bn-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechLang: 'mr-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechLang: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechLang: 'pa-IN' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', speechLang: 'ur-PK', dir: 'rtl' },
  { code: 'fr', name: 'French', nativeName: 'Français', speechLang: 'fr-FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', speechLang: 'de-DE' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', speechLang: 'es-ES' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', speechLang: 'it-IT' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', speechLang: 'pt-BR' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', speechLang: 'nl-NL' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', speechLang: 'ru-RU' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', speechLang: 'ja-JP' },
  { code: 'zh', name: 'Chinese (Simplified)', nativeName: '简体中文', speechLang: 'zh-CN' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', speechLang: 'zh-TW' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', speechLang: 'ko-KR' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', speechLang: 'ar-SA', dir: 'rtl' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', speechLang: 'tr-TR' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', speechLang: 'vi-VN' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', speechLang: 'th-TH' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', speechLang: 'id-ID' },
];

export function getLanguageByCode(code: string): LanguageOption | undefined {
  if (code === 'auto') return AUTO_DETECT_OPTION;
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === code);
}

export function resolveLanguageCodeByName(nameOrCode: string): string | undefined {
  const normalized = nameOrCode.trim().toLowerCase();
  const exact = SUPPORTED_LANGUAGES.find(
    (lang) =>
      lang.code.toLowerCase() === normalized ||
      lang.name.toLowerCase() === normalized
  );
  if (exact) return exact.code;
  const partial = SUPPORTED_LANGUAGES.find((lang) =>
    lang.name.toLowerCase().includes(normalized)
  );
  return partial?.code;
}
