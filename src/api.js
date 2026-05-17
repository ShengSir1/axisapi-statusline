import fs from 'node:fs';
import { PATHS } from './paths.js';
import { readJsonFile, writeJsonFile, normalizeBaseUrl } from './utils.js';

export function readCache() {
  return readJsonFile(PATHS.axisCache, null);
}

export function writeCache(data) {
  writeJsonFile(PATHS.axisCache, data, { mode: 0o600 });
}

export function clearCache() {
  try { fs.unlinkSync(PATHS.axisCache); } catch { /* ignore */ }
}

function cacheFresh(cache, seconds) {
  if (!cache?.savedAt || !cache?.data) return false;
  const ageMs = Date.now() - new Date(cache.savedAt).getTime();
  return ageMs >= 0 && ageMs < seconds * 1000;
}

export async function getStatuslineInfo(config, { force = false } = {}) {
  if (!config?.baseUrl || !config?.apiKey) return null;

  const cacheSeconds = Number(config.cacheSeconds ?? 30);
  const cache = readCache();
  if (!force && cacheFresh(cache, cacheSeconds)) return cache.data;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(config.timeoutMs ?? 1200));

  try {
    const url = `${normalizeBaseUrl(config.baseUrl)}${config.endpointPath || '/api/statusline/me'}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        Accept: 'application/json',
        'User-Agent': '@axisapi/statusline/0.1.0',
      },
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    writeCache({ savedAt: new Date().toISOString(), data });
    return data;
  } catch {
    // On API failure, fallback to stale cache if present.
    return cache?.data || null;
  } finally {
    clearTimeout(timeout);
  }
}
