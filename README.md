# Bing Translate API

逆向 Bing Translator Web API 并封装为开放的 REST + 流式 API 服务。

## 功能特性

- **REST API**: 翻译、语言检测、获取支持的语言列表
- **SSE 流式**: Server-Sent Events 实时流式翻译输出
- **WebSocket**: 双向实时通信
- **缓存支持**: LRU 缓存提高性能
- **自动认证**: JWT Token 自动获取和刷新

## 安装

```bash
pnpm install
```

## 启动

```bash
# 生产模式
pnpm start

# 开发模式（文件变化自动重启）
pnpm dev
```

默认端口: `3000`

## API 文档

### REST API

#### 翻译文本

```http
POST /api/translate
Content-Type: application/json

{
  "text": "Hello world",
  "to": "zh-Hans",
  "from": "en"  // 可选，不填则自动检测
}
```

响应:
```json
{
  "success": true,
  "cached": false,
  "data": {
    "detectedLanguage": "en",
    "confidence": 0.9,
    "translations": [
      {
        "text": "你好，世界",
        "to": "zh-Hans"
      }
    ]
  }
}
```

#### 语言检测

```http
POST /api/detect
Content-Type: application/json

{
  "text": "Bonjour le monde"
}
```

响应:
```json
{
  "success": true,
  "cached": false,
  "data": {
    "language": "fr",
    "confidence": 1,
    "isTranslationSupported": true,
    "isTransliterationSupported": false,
    "alternatives": []
  }
}
```

#### 获取支持的语言

```http
GET /api/languages
```

#### 健康检查

```http
GET /api/health
```

### SSE 流式 API

```http
GET /api/stream?text=Hello%20world&to=zh-Hans
```

事件流:
```
event: detection
data: {"status":"detecting","text":"Hello world"}

event: detected
data: {"language":"en","confidence":0.9}

event: translation
data: {"status":"translating","from":"en","to":"zh-Hans"}

event: chunk
data: {"chunk":"你","progress":0.2,"index":0}

event: complete
data: {"fullText":"你好，世界","detectedLanguage":"en","targetLanguage":"zh-Hans"}
```

### WebSocket

```javascript
const ws = new WebSocket('ws://localhost:3000/ws/translate');

ws.onopen = () => {
  ws.send(JSON.stringify({
    text: 'Hello world',
    to: 'zh-Hans'
  }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(data.type, data.data);
};
```

消息类型:
- `status`: 状态更新
- `detected`: 语言检测结果
- `chunk`: 翻译片段
- `done`: 翻译完成
- `error`: 错误信息

## 测试

```bash
pnpm test
```

## 项目结构

```
src/
├── index.js              # 应用入口
├── bing/
│   ├── auth.js           # JWT Token 认证
│   ├── client.js         # Bing API 客户端
│   └── parser.js         # 响应解析器
├── api/
│   ├── rest.js           # REST API 路由
│   └── stream.js         # SSE + WebSocket 路由
├── cache.js              # LRU 缓存
└── utils/
    ├── logger.js         # 日志工具
    └── validator.js      # 输入验证
```

## 技术栈

- **Fastify**: 高性能 Web 框架
- **undici**: HTTP 客户端
- **@fastify/websocket**: WebSocket 支持
- **lru-cache**: LRU 缓存
- **pnpm**: 包管理器

## 注意事项

- 本服务逆向自 Bing Translator Web API，仅供学习研究使用
- JWT Token 有效期约 10 分钟，会自动刷新
- 有频率限制，请勿高频请求
- 生产环境建议使用官方 Microsoft Translator API
