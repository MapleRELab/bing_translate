import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import restRoutes from './api/rest.js';
import streamRoutes from './api/stream.js';
import logger from './utils/logger.js';

const app = Fastify({
  logger: true,
  bodyLimit: 1048576 // 1MB
});

// 注册 WebSocket 插件
await app.register(websocket);

// 注册 SSE 支持（通过自定义响应头）
app.addHook('onRequest', async (request, reply) => {
  if (request.url.startsWith('/api/stream')) {
    reply.raw.setHeader('Access-Control-Allow-Origin', '*');
    reply.raw.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    reply.raw.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
});

// 注册 CORS
app.addHook('preHandler', async (request, reply) => {
  reply.header('Access-Control-Allow-Origin', '*');
  reply.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  reply.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (request.method === 'OPTIONS') {
    reply.code(204).send();
  }
});

// 注册路由
await app.register(restRoutes);
await app.register(streamRoutes);

// 全局错误处理
app.setErrorHandler((error, request, reply) => {
  logger.error('Unhandled error:', error);
  reply.code(500).send({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// 404 处理
app.setNotFoundHandler((request, reply) => {
  reply.code(404).send({
    success: false,
    error: 'Not found',
    path: request.url
  });
});

// 启动服务器
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

try {
  await app.listen({ port: PORT, host: HOST });
  logger.info(`Bing Translate API server started`);
  logger.info(`REST API: http://${HOST}:${PORT}/api/translate`);
  logger.info(`SSE Stream: http://${HOST}:${PORT}/api/stream`);
  logger.info(`WebSocket: ws://${HOST}:${PORT}/ws/translate`);
  logger.info(`Health check: http://${HOST}:${PORT}/api/health`);
} catch (error) {
  logger.error('Failed to start server:', error);
  process.exit(1);
}

// 优雅关闭
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  await app.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received. Shutting down gracefully...');
  await app.close();
  process.exit(0);
});

export default app;
