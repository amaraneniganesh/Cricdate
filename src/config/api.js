const rawBase =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE
    ? String(import.meta.env.VITE_API_BASE).trim().replace(/\/+$/, '')
    : '';

const CRYPTO_SECRET =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_CRYPTO_KEY
    ? String(import.meta.env.VITE_API_CRYPTO_KEY).trim()
    : 'cricdate-net-cipher-2026-v1';

export const API_BASE = rawBase;

export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${normalized}` : normalized;
}

let cachedAesKeyPromise = null;

async function getAesKey() {
  if (!cachedAesKeyPromise) {
    cachedAesKeyPromise = (async () => {
      const enc = new TextEncoder().encode(CRYPTO_SECRET);
      const hash = await window.crypto.subtle.digest('SHA-256', enc);
      return window.crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['decrypt']);
    })();
  }
  return cachedAesKeyPromise;
}

function base64ToBytes(b64) {
  const bin = window.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function decryptPayload(b64) {
  const packed = base64ToBytes(b64);
  const iv = packed.slice(0, 12);
  const cipherWithTag = packed.slice(12);
  const key = await getAesKey();
  const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherWithTag);
  return new TextDecoder().decode(plainBuf);
}

function getDeviceId() {
  try {
    let id = localStorage.getItem('cricdate_dev_id');
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('cricdate_dev_id', id);
    }
    return id;
  } catch {
    return 'web';
  }
}

let fetchInstalled = false;

/**
 * Transparently decrypts AES-256-GCM encrypted API responses ({ enc: 1, d })
 * while keeping Network Tab payloads encrypted.
 */
export function installEncryptedFetch() {
  if (fetchInstalled || typeof window === 'undefined' || !window.fetch) return;
  fetchInstalled = true;

  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input, init = {}) => {
    const urlStr = typeof input === 'string' ? input : input?.url || '';
    const isApiCall =
      (API_BASE && urlStr.startsWith(API_BASE)) ||
      urlStr.startsWith('/api/') ||
      urlStr.includes('/api/');

    let nextInit = init;
    if (isApiCall) {
      const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
      if (!headers.has('X-Device-Id')) {
        headers.set('X-Device-Id', getDeviceId());
      }
      nextInit = { ...init, headers };
    }

    const res = await nativeFetch(input, nextInit);
    if (!isApiCall) return res;

    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return res;

    const rawText = await res.text();
    try {
      const parsed = JSON.parse(rawText);
      if (parsed && parsed.enc === 1 && typeof parsed.d === 'string') {
        const plainText = await decryptPayload(parsed.d);
        return new Response(plainText, {
          status: res.status,
          statusText: res.statusText,
          headers: res.headers,
        });
      }
    } catch {}

    return new Response(rawText, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    });
  };
}

export default API_BASE;
