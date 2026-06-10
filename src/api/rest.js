import bingClient from '../bing/client.js';
import cache from '../cache.js';
import logger from '../utils/logger.js';
import { validateTranslationRequest, validateDetectionRequest } from '../utils/validator.js';

async function restRoutes(fastify) {
  // 翻译接口
  fastify.post('/api/translate', async (request, reply) => {
    try {
      const { text, to, from } = validateTranslationRequest(request.body);

      // 检查缓存
      const cacheKey = { text, to, from };
      const cached = cache.get('translate', cacheKey);
      if (cached) {
        logger.info('Cache hit for translation');
        return {
          success: true,
          cached: true,
          data: cached
        };
      }

      logger.info(`Translating: ${text.substring(0, 50)}... to ${to}`);
      const result = await bingClient.translate(text, from, to);

      // 存入缓存
      cache.set('translate', cacheKey, result);

      return {
        success: true,
        cached: false,
        data: result[0]
      };
    } catch (error) {
      logger.error('Translation error:', error.message);
      reply.code(500);
      return {
        success: false,
        error: error.message
      };
    }
  });

  // 语言检测接口
  fastify.post('/api/detect', async (request, reply) => {
    try {
      const { text } = validateDetectionRequest(request.body);

      // 检查缓存
      const cacheKey = { text };
      const cached = cache.get('detect', cacheKey);
      if (cached) {
        logger.info('Cache hit for detection');
        return {
          success: true,
          cached: true,
          data: cached
        };
      }

      logger.info(`Detecting language for: ${text.substring(0, 50)}...`);
      const result = await bingClient.detect(text);

      // 存入缓存
      cache.set('detect', cacheKey, result);

      return {
        success: true,
        cached: false,
        data: result[0]
      };
    } catch (error) {
      logger.error('Detection error:', error.message);
      reply.code(500);
      return {
        success: false,
        error: error.message
      };
    }
  });

  // 获取支持的语言列表
  fastify.get('/api/languages', async (request, reply) => {
    try {
      const cached = cache.get('languages', {});
      if (cached) {
        logger.info('Cache hit for languages');
        return {
          success: true,
          cached: true,
          data: cached
        };
      }

      logger.info('Fetching supported languages');
      const result = await bingClient.getLanguages();

      cache.set('languages', {}, result);

      return {
        success: true,
        cached: false,
        data: result
      };
    } catch (error) {
      logger.error('Languages fetch error:', error.message);
      reply.code(500);
      return {
        success: false,
        error: error.message
      };
    }
  });

  // 健康检查
  fastify.get('/api/health', async (request, reply) => {
    const cacheStats = cache.getStats();
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      cache: cacheStats
    };
  });
}

export default restRoutes;
