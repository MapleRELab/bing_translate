import bingClient from '../bing/client.js';
import logger from '../utils/logger.js';
import { validateTranslationRequest, validateDetectionRequest } from '../utils/validator.js';

async function streamRoutes(fastify) {
  // SSE 流式翻译接口
  fastify.get('/api/stream', async (request, reply) => {
    const { text, to, from } = request.query;

    try {
      validateTranslationRequest({ text, to, from });
    } catch (error) {
      reply.code(400);
      return { error: error.message };
    }

    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });

    const sendEvent = (event, data) => {
      reply.raw.write(`event: ${event}\n`);
      reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      // 发送检测事件
      sendEvent('detection', {
        status: 'detecting',
        text: text.substring(0, 100)
      });

      let detectedLang = from;
      if (!detectedLang) {
        const detectionResult = await bingClient.detect(text);
        detectedLang = detectionResult[0]?.language || 'unknown';
        sendEvent('detected', {
          language: detectedLang,
          confidence: detectionResult[0]?.confidence || 0
        });
      }

      // 发送翻译开始事件
      sendEvent('translation', {
        status: 'translating',
        from: detectedLang,
        to
      });

      // 执行翻译
      const result = await bingClient.translate(text, detectedLang, to);
      const translatedText = result[0]?.translations[0]?.text || '';

      // 模拟流式输出（逐字发送）
      const chars = translatedText.split('');
      for (let i = 0; i < chars.length; i++) {
        sendEvent('chunk', {
          chunk: chars[i],
          progress: (i + 1) / chars.length,
          index: i
        });

        // 添加小延迟模拟流式效果（5ms 每字符）
        await new Promise(resolve => setTimeout(resolve, 5));
      }

      // 发送完成事件
      sendEvent('complete', {
        fullText: translatedText,
        detectedLanguage: detectedLang,
        targetLanguage: to
      });

      reply.raw.end();
    } catch (error) {
      logger.error('SSE stream error:', error.message);
      sendEvent('error', {
        message: error.message
      });
      reply.raw.end();
    }
  });

  // WebSocket 实时翻译
  fastify.register(async (fastifyInstance) => {
    fastifyInstance.get('/ws/translate', { websocket: true }, (connection, req) => {
      logger.info('WebSocket client connected');

      connection.on('message', async (message) => {
        try {
          const data = JSON.parse(message.toString());
          const { text, to, from } = data;

          // 验证输入
          validateTranslationRequest({ text, to, from });

          // 发送检测状态
          connection.send(JSON.stringify({
            type: 'status',
            data: { status: 'detecting' }
          }));

          let detectedLang = from;
          if (!detectedLang) {
            const detectionResult = await bingClient.detect(text);
            detectedLang = detectionResult[0]?.language || 'unknown';

            connection.send(JSON.stringify({
              type: 'detected',
              data: {
                language: detectedLang,
                confidence: detectionResult[0]?.confidence || 0
              }
            }));
          }

          // 发送翻译状态
          connection.send(JSON.stringify({
            type: 'status',
            data: { status: 'translating' }
          }));

          // 执行翻译
          const result = await bingClient.translate(text, detectedLang, to);
          const translatedText = result[0]?.translations[0]?.text || '';

          // 逐字发送翻译结果
          const chars = translatedText.split('');
          for (let i = 0; i < chars.length; i++) {
            connection.send(JSON.stringify({
              type: 'chunk',
              data: {
                chunk: chars[i],
                progress: (i + 1) / chars.length,
                index: i
              }
            }));

            await new Promise(resolve => setTimeout(resolve, 5));
          }

          // 发送完成事件
          connection.send(JSON.stringify({
            type: 'done',
            data: {
              fullText: translatedText,
              detectedLanguage: detectedLang,
              targetLanguage: to
            }
          }));
        } catch (error) {
          logger.error('WebSocket error:', error.message);
          connection.send(JSON.stringify({
            type: 'error',
            data: { message: error.message }
          }));
        }
      });

      connection.on('close', () => {
        logger.info('WebSocket client disconnected');
      });
    });
  });
}

export default streamRoutes;
