import { describe, it, expect } from 'vitest';

const BASE_URL = 'http://localhost:3000';

describe('Bing Translate API', () => {
  describe('REST API', () => {
    it('should translate text', async () => {
      const response = await fetch(`${BASE_URL}/api/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Hello world', to: 'zh-Hans' })
      });

      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data.translations[0].text).toBe('你好，世界');
    });

    it('should detect language', async () => {
      const response = await fetch(`${BASE_URL}/api/detect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Bonjour le monde' })
      });

      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data.language).toBe('fr');
    });

    it('should return supported languages', async () => {
      const response = await fetch(`${BASE_URL}/api/languages`);
      const data = await response.json();

      expect(data.success).toBe(true);
      expect(Object.keys(data.data.translation).length).toBeGreaterThan(100);
    });

    it('should return health status', async () => {
      const response = await fetch(`${BASE_URL}/api/health`);
      const data = await response.json();

      expect(data.status).toBe('ok');
      expect(data.cache).toBeDefined();
    });

    it('should handle invalid input', async () => {
      const response = await fetch(`${BASE_URL}/api/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '', to: 'zh-Hans' })
      });

      const data = await response.json();
      expect(data.success).toBe(false);
    });
  });

  describe('SSE Stream', () => {
    it('should stream translation events', async () => {
      const response = await fetch(`${BASE_URL}/api/stream?text=Hello&to=zh-Hans`);
      const text = await response.text();

      expect(text).toContain('event: detection');
      expect(text).toContain('event: detected');
      expect(text).toContain('event: translation');
      expect(text).toContain('event: chunk');
      expect(text).toContain('event: complete');
    });
  });
});
