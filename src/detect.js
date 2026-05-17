import fs from 'node:fs';
import path from 'node:path';
import initSqlJs from 'sql.js';
import { PATHS } from './paths.js';
import {
  readJsonFile,
  looksLikeAxisApiBaseUrl,
  isUsableApiKey,
  normalizeBaseUrl,
  fileExists,
} from './utils.js';

function providerFromEnvObject(env, source) {
  const baseUrl = env.ANTHROPIC_BASE_URL || env.CLAUDE_API_BASE_URL || env.AXISAPI_BASE_URL;
  const apiKey = env.ANTHROPIC_AUTH_TOKEN || env.ANTHROPIC_API_KEY || env.AXISAPI_API_KEY;
  const model = env.ANTHROPIC_MODEL || env.ANTHROPIC_DEFAULT_SONNET_MODEL || env.CLAUDE_MODEL || env.AXISAPI_MODEL;

  if (!looksLikeAxisApiBaseUrl(baseUrl)) return null;
  if (!isUsableApiKey(apiKey)) return null;

  return {
    source,
    baseUrl: normalizeBaseUrl(baseUrl),
    apiKey: String(apiKey).trim(),
    model: model ? String(model).trim() : '',
  };
}

export function detectFromProcessEnv() {
  return providerFromEnvObject(process.env, 'env');
}

export function detectFromClaudeSettings() {
  const settings = readJsonFile(PATHS.claudeSettings, null);
  if (!settings) return null;

  const candidates = [];
  if (settings.env) candidates.push(settings.env);

  // Some users may store provider-like config in nested areas.
  for (const value of Object.values(settings)) {
    if (value && typeof value === 'object' && value.env) candidates.push(value.env);
  }

  for (const env of candidates) {
    const hit = providerFromEnvObject(env, 'claude-settings');
    if (hit) return hit;
  }

  return null;
}

function findAxisProviderInObject(obj) {
  const hits = [];

  function walk(value, path = '') {
    if (!value || typeof value !== 'object') return;

    if (value.env && typeof value.env === 'object') {
      const p = providerFromEnvObject(value.env, `json:${path || 'root'}`);
      if (p) hits.push(p);
    }

    const direct = providerFromEnvObject(value, `json:${path || 'root'}`);
    if (direct) hits.push(direct);

    for (const [key, child] of Object.entries(value)) {
      if (child && typeof child === 'object') walk(child, path ? `${path}.${key}` : key);
    }
  }

  walk(obj);
  return hits[0] || null;
}

export function detectFromCcSwitchJsonFiles() {
  const files = [PATHS.ccSwitchSettings, PATHS.ccSwitchLegacyConfig];
  for (const file of files) {
    const json = readJsonFile(file, null);
    if (!json) continue;
    const provider = findAxisProviderInObject(json);
    if (provider) return { ...provider, source: `ccswitch-json:${path.basename(file)}` };
  }
  return null;
}

function quoteIdent(name) {
  return `"${String(name).replace(/"/g, '""')}"`;
}

function extractProviderFromText(text, source) {
  const lower = text.toLowerCase();
  if (!lower.includes('axisapi') && !lower.includes('axis-api')) return null;

  // Try JSON parse first. Database cells often contain JSON strings.
  const jsonCandidates = [];
  const trimmed = text.trim();
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    jsonCandidates.push(trimmed);
  }

  for (const candidate of jsonCandidates) {
    try {
      const obj = JSON.parse(candidate);
      const hit = findAxisProviderInObject(obj);
      if (hit) return { ...hit, source };
    } catch { /* ignore */ }
  }

  // Fallback regex for serialized JSON embedded in a larger DB row.
  const get = (key) => {
    const patterns = [
      new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`, 'i'),
      new RegExp(`${key}\\s*[=:]\\s*([^,;\\s"}]+)`, 'i'),
    ];
    for (const p of patterns) {
      const m = text.match(p);
      if (m?.[1]) return m[1];
    }
    return '';
  };

  const baseUrl = get('ANTHROPIC_BASE_URL') || get('baseUrl') || get('base_url');
  const apiKey = get('ANTHROPIC_AUTH_TOKEN') || get('ANTHROPIC_API_KEY') || get('apiKey') || get('api_key');
  const model = get('ANTHROPIC_MODEL') || get('model');

  if (!looksLikeAxisApiBaseUrl(baseUrl)) return null;
  if (!isUsableApiKey(apiKey)) return null;

  return {
    source,
    baseUrl: normalizeBaseUrl(baseUrl),
    apiKey: String(apiKey).trim(),
    model: model ? String(model).trim() : '',
  };
}

export async function detectFromCcSwitchDb() {
  if (!fileExists(PATHS.ccSwitchDb)) return null;

  try {
    const SQL = await initSqlJs();
    const data = fs.readFileSync(PATHS.ccSwitchDb);
    const db = new SQL.Database(data);

    const tableResult = db.exec(`SELECT name FROM sqlite_master WHERE type='table'`);
    const tableRows = tableResult?.[0]?.values || [];

    for (const [table] of tableRows) {
      // Limit rows for speed and safety. Provider table is normally small.
      let result;
      try {
        result = db.exec(`SELECT * FROM ${quoteIdent(table)} LIMIT 1000`);
      } catch {
        continue;
      }

      for (const r of result) {
        const cols = r.columns || [];
        for (const row of r.values || []) {
          const obj = {};
          cols.forEach((col, idx) => { obj[col] = row[idx]; });
          const text = JSON.stringify(obj);
          const hit = extractProviderFromText(text, `ccswitch-db:${table}`);
          if (hit) {
            db.close();
            return hit;
          }
        }
      }
    }

    db.close();
  } catch {
    return null;
  }

  return null;
}

export async function detectAxisProvider(overrides = {}) {
  if (overrides.baseUrl && overrides.apiKey) {
    return {
      source: 'cli-options',
      baseUrl: normalizeBaseUrl(overrides.baseUrl),
      apiKey: String(overrides.apiKey).trim(),
      model: overrides.model || '',
    };
  }

  return (
    detectFromProcessEnv() ||
    detectFromClaudeSettings() ||
    detectFromCcSwitchJsonFiles() ||
    await detectFromCcSwitchDb()
  );
}
