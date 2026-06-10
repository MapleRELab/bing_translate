import { LRUCache } from 'lru-cache';
import crypto from 'crypto';

const cache = new LRUCache({
  max: 1000,
  ttl: 24 * 60 * 60 * 1000 // 24 小时
});

function generateCacheKey(type, params) {
  const keyData = `${type}-${JSON.stringify(params)}`;
  return crypto.createHash('md5').update(keyData).digest('hex');
}

function get(type, params) {
  const key = generateCacheKey(type, params);
  return cache.get(key);
}

function set(type, params, value) {
  const key = generateCacheKey(type, params);
  cache.set(key, value);
}

function invalidate(type, params) {
  const key = generateCacheKey(type, params);
  cache.delete(key);
}

function clear() {
  cache.clear();
}

function getStats() {
  return {
    size: cache.size,
    maxSize: cache.max
  };
}

export default {
  get,
  set,
  invalidate,
  clear,
  getStats
};
