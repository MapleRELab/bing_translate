function parseTranslationResponse(data) {
  try {
    // Bing Translator API 返回格式可能有所不同，这里处理常见格式
    if (Array.isArray(data)) {
      return data.map(item => {
        const detectedLanguage = item.detectedLanguage?.language || 'unknown';
        const confidence = item.detectedLanguage?.score || 0;
        const translations = item.translations?.map(t => ({
          text: t.text,
          to: t.to
        })) || [];

        return {
          detectedLanguage,
          confidence,
          translations
        };
      });
    }

    // 单个对象格式
    if (data.translation) {
      return [{
        detectedLanguage: data.from || 'unknown',
        confidence: data.confidence || 1.0,
        translations: [{
          text: data.translation,
          to: data.to
        }]
      }];
    }

    return data;
  } catch (error) {
    console.error('Parse translation response error:', error);
    throw new Error(`Failed to parse translation response: ${error.message}`);
  }
}

function parseDetectionResponse(data) {
  try {
    if (Array.isArray(data)) {
      return data.map(item => ({
        language: item.language || 'unknown',
        confidence: item.score || 0,
        isTranslationSupported: item.isTranslationSupported ?? true,
        isTransliterationSupported: item.isTransliterationSupported ?? false,
        alternatives: item.alternatives || []
      }));
    }

    if (data.language) {
      return [{
        language: data.language,
        confidence: data.confidence || data.score || 0,
        isTranslationSupported: true,
        isTransliterationSupported: false,
        alternatives: []
      }];
    }

    return data;
  } catch (error) {
    console.error('Parse detection response error:', error);
    throw new Error(`Failed to parse detection response: ${error.message}`);
  }
}

function parseLanguagesResponse(data) {
  try {
    return {
      translation: data.translation || {},
      transliteration: data.transliteration || {},
      dictionary: data.dictionary || {}
    };
  } catch (error) {
    console.error('Parse languages response error:', error);
    throw new Error(`Failed to parse languages response: ${error.message}`);
  }
}

function extractErrorMessage(response) {
  // 尝试从响应中提取错误信息
  if (response.statusCode === 429) {
    return 'Rate limit exceeded. Please try again later.';
  }
  if (response.statusCode === 403) {
    return 'Access forbidden. Authentication may have expired.';
  }
  if (response.statusCode === 400) {
    return 'Bad request. Invalid parameters.';
  }
  return `HTTP Error: ${response.statusCode}`;
}

export {
  parseTranslationResponse,
  parseDetectionResponse,
  parseLanguagesResponse,
  extractErrorMessage
};
