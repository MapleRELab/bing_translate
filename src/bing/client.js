import { request } from 'undici';
import crypto from 'crypto';
import { getValidToken, getRandomUserAgent, resetSession } from './auth.js';
import {
  parseTranslationResponse,
  parseDetectionResponse,
  parseLanguagesResponse,
  extractErrorMessage
} from './parser.js';

const API_BASE = 'https://api-edge.cognitive.microsofttranslator.com';

const ENDPOINTS = {
  translate: `${API_BASE}/translate`,
  detect: `${API_BASE}/detect`,
  languages: `${API_BASE}/languages`
};

const API_VERSION = '3.0';

class BingClient {
  constructor() {
    this.maxRetries = 3;
    this.retryDelay = 1000;
  }

  async buildHeaders() {
    const token = await getValidToken();

    return {
      'User-Agent': getRandomUserAgent(),
      'Referer': 'https://www.bing.com/translator',
      'Origin': 'https://www.bing.com',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-ClientTraceId': crypto.randomUUID()
    };
  }

  async makeRequest(url, options = {}, retryCount = 0) {
    try {
      const headers = await this.buildHeaders();
      const response = await request(url, {
        ...options,
        headers: { ...headers, ...options.headers }
      });

      const statusCode = response.statusCode;

      // 处理速率限制
      if (statusCode === 429) {
        if (retryCount < this.maxRetries) {
          const delay = this.retryDelay * Math.pow(2, retryCount);
          console.warn(`Rate limited. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return this.makeRequest(url, options, retryCount + 1);
        }
        throw new Error('Rate limit exceeded after retries');
      }

      // 处理认证失败
      if (statusCode === 403 || statusCode === 401) {
        if (retryCount < this.maxRetries) {
          console.warn('Auth expired. Refreshing token...');
          resetSession();
          await new Promise(resolve => setTimeout(resolve, 500));
          return this.makeRequest(url, options, retryCount + 1);
        }
        throw new Error('Authentication failed after retries');
      }

      if (statusCode < 200 || statusCode >= 300) {
        const errorMsg = extractErrorMessage(response);
        throw new Error(errorMsg);
      }

      const contentType = response.headers['content-type'] || '';
      let data;

      if (contentType.includes('application/json')) {
        data = await response.body.json();
      } else {
        const text = await response.body.text();
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }

      return { statusCode, data };
    } catch (error) {
      if (error.message.includes('Rate limit') || error.message.includes('Authentication')) {
        throw error;
      }
      throw new Error(`Request failed: ${error.message}`);
    }
  }

  async translate(text, from, to) {
    const url = new URL(ENDPOINTS.translate);
    url.searchParams.set('api-version', API_VERSION);
    if (from) url.searchParams.set('from', from);
    url.searchParams.set('to', to);

    const body = [{ Text: text }];

    const { data } = await this.makeRequest(url.toString(), {
      method: 'POST',
      body: JSON.stringify(body)
    });

    return parseTranslationResponse(data);
  }

  async detect(text) {
    const url = new URL(ENDPOINTS.detect);
    url.searchParams.set('api-version', API_VERSION);

    const body = [{ Text: text }];

    const { data } = await this.makeRequest(url.toString(), {
      method: 'POST',
      body: JSON.stringify(body)
    });

    return parseDetectionResponse(data);
  }

  async getLanguages() {
    const url = new URL(ENDPOINTS.languages);
    url.searchParams.set('api-version', API_VERSION);

    const { data } = await this.makeRequest(url.toString(), {
      method: 'GET'
    });

    return parseLanguagesResponse(data);
  }
}

export default new BingClient();
