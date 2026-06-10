const MAX_TEXT_LENGTH = 5000;

const SUPPORTED_LANGUAGES = new Set([
  'af', 'ar', 'bg', 'bn', 'bs', 'ca', 'cs', 'cy', 'da', 'de',
  'el', 'en', 'es', 'et', 'fa', 'fi', 'fil', 'fj', 'fr', 'he',
  'hi', 'hr', 'ht', 'hu', 'id', 'is', 'it', 'ja', 'ko', 'lt',
  'lv', 'mg', 'ms', 'mt', 'mww', 'nb', 'nl', 'otq', 'pa', 'pl',
  'pt', 'ro', 'ru', 'sk', 'sl', 'sm', 'sr-Cyrl', 'sr-Latn', 'sv',
  'sw', 'ta', 'te', 'th', 'ti', 'tlh-Latn', 'tlh-Piqd', 'to',
  'tr', 'ty', 'uk', 'ur', 'vi', 'zh-Hans', 'zh-Hant', 'yua'
]);

function validateText(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Text is required and must be a string');
  }

  if (text.length > MAX_TEXT_LENGTH) {
    throw new Error(`Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters`);
  }

  if (text.trim().length === 0) {
    throw new Error('Text cannot be empty or whitespace only');
  }

  return text.trim();
}

function validateLanguageCode(code, fieldName = 'language') {
  if (!code || typeof code !== 'string') {
    throw new Error(`${fieldName} is required and must be a string`);
  }

  const normalizedCode = code.toLowerCase();

  // 允许 zh-hans / zh-hant 等变体
  if (SUPPORTED_LANGUAGES.has(code) || SUPPORTED_LANGUAGES.has(normalizedCode)) {
    return code;
  }

  // 对于常见语言代码做宽松匹配
  const commonCodes = ['en', 'zh', 'ja', 'ko', 'fr', 'de', 'es', 'ru', 'ar', 'pt'];
  if (commonCodes.includes(normalizedCode)) {
    return code;
  }

  throw new Error(`Unsupported language code: ${code}`);
}

function validateTranslationRequest(body) {
  const { text, to, from } = body;

  validateText(text);
  validateLanguageCode(to, 'to');

  if (from) {
    validateLanguageCode(from, 'from');
  }

  return {
    text: validateText(text),
    to,
    from: from || undefined
  };
}

function validateDetectionRequest(body) {
  const { text } = body;
  return {
    text: validateText(text)
  };
}

export {
  validateText,
  validateLanguageCode,
  validateTranslationRequest,
  validateDetectionRequest,
  MAX_TEXT_LENGTH
};
