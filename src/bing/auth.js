import { request } from 'undici';

const BING_TRANSLATOR_URL = 'https://www.bing.com/translator';
const TOKEN_ENDPOINT = 'https://edge.microsoft.com/translate/auth';

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
];

let jwtToken = null;
let tokenExpiry = 0;
let cookies = '';

function getRandomUserAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

async function fetchJWTToken() {
  try {
    // 首先访问 Bing Translator 获取 cookies
    const initialResponse = await request(BING_TRANSLATOR_URL, {
      method: 'GET',
      headers: {
        'User-Agent': getRandomUserAgent(),
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    const setCookies = initialResponse.headers['set-cookie'];
    if (setCookies) {
      const cookieArray = Array.isArray(setCookies) ? setCookies : [setCookies];
      cookies = cookieArray.map(c => c.split(';')[0]).join('; ');
    }

    // 消耗 body
    await initialResponse.body.dump();

    // 然后从 Microsoft Edge Translate Auth 端点获取 JWT token
    const tokenResponse = await request(TOKEN_ENDPOINT, {
      method: 'GET',
      headers: {
        'User-Agent': getRandomUserAgent(),
        'Referer': BING_TRANSLATOR_URL,
        'Origin': 'https://www.bing.com',
        'Cookie': cookies || ''
      }
    });

    if (tokenResponse.statusCode !== 200) {
      throw new Error(`Token endpoint returned ${tokenResponse.statusCode}`);
    }

    jwtToken = await tokenResponse.body.text();
    jwtToken = jwtToken.trim();

    console.log('Token received, length:', jwtToken.length);

    if (!jwtToken || jwtToken.length < 10) {
      throw new Error('Invalid token received (too short)');
    }

    // JWT token 通常有效期为 10 分钟
    tokenExpiry = Date.now() + 8 * 60 * 1000; // 8 分钟后刷新

    console.log('JWT token refreshed successfully');
    return jwtToken;
  } catch (error) {
    console.error('Failed to fetch JWT token:', error.message);
    throw new Error(`JWT token fetch failed: ${error.message}`);
  }
}

async function getValidToken() {
  if (!jwtToken || Date.now() > tokenExpiry) {
    return await fetchJWTToken();
  }
  return jwtToken;
}

async function getCookies() {
  if (!cookies) {
    await getValidToken();
  }
  return cookies;
}

function resetSession() {
  jwtToken = null;
  tokenExpiry = 0;
  cookies = '';
}

export {
  getValidToken,
  getCookies,
  getRandomUserAgent,
  resetSession
};
