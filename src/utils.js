import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

export function readJsonFile(file, fallback = null) {
  try {
    if (!fs.existsSync(file)) return fallback;
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJsonFile(file, data, { mode } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, { encoding: 'utf8', mode });
  fs.renameSync(tmp, file);
  if (mode && process.platform !== 'win32') {
    try { fs.chmodSync(file, mode); } catch { /* ignore */ }
  }
}

export function fileExists(file) {
  try { return fs.existsSync(file); } catch { return false; }
}

export function maskSecret(value) {
  if (!value) return '';
  const s = String(value);
  if (s.length <= 8) return `${s.slice(0, 2)}****`;
  return `${s.slice(0, 6)}****${s.slice(-4)}`;
}

export function normalizeBaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function isLocalProxy(url) {
  const text = String(url || '').toLowerCase();
  return text.includes('127.0.0.1') || text.includes('localhost') || text.includes('0.0.0.0');
}

export function isUsableApiKey(key) {
  const text = String(key || '').trim();
  return Boolean(text) && text !== 'PROXY_MANAGED' && text !== 'PLACEHOLDER' && text !== '<API_KEY>';
}

export function looksLikeAxisApiBaseUrl(url) {
  const text = String(url || '').toLowerCase();
  const extra = String(process.env.AXISAPI_MATCH_HOST || '')
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  const keywords = ['axisapi', 'axis-api', 'axisapi.cn', 'api.axisapi.cn', ...extra];
  return keywords.some((k) => text.includes(k));
}

export function formatCurrency(amount, currency = 'CNY') {
  if (amount === undefined || amount === null || amount === '') return '';
  const num = Number(amount);
  if (!Number.isFinite(num)) return String(amount);
  const symbol = currency === 'CNY' || currency === 'RMB' ? '¥' : currency === 'USD' ? '$' : `${currency} `;
  return `${symbol}${num.toFixed(2)}`;
}

export function shortModelName(model) {
  const raw = String(model || '').trim();
  if (!raw) return 'Claude';
  const lower = raw.toLowerCase();
  if (lower.includes('sonnet')) return raw.includes('4-5') || raw.includes('4.5') ? 'Sonnet 4.5' : 'Sonnet';
  if (lower.includes('opus')) return raw.includes('4-5') || raw.includes('4.5') ? 'Opus 4.5' : 'Opus';
  if (lower.includes('haiku')) return 'Haiku';
  return raw.replace(/^claude-/, '').replace(/-/g, ' ');
}

export async function promptText(question, { secret = false, defaultValue = '' } = {}) {
  const rl = readline.createInterface({ input, output });
  try {
    const suffix = defaultValue ? ` (${secret ? maskSecret(defaultValue) : defaultValue})` : '';
    const answer = await rl.question(`${question}${suffix}: `);
    return answer.trim() || defaultValue;
  } finally {
    rl.close();
  }
}

export async function readStdinJson() {
  if (process.stdin.isTTY) return {};

  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

export function safeJoin(parts, sep = ' · ') {
  return parts.map((x) => String(x || '').trim()).filter(Boolean).join(sep);
}

export function green(text) { return `\x1b[32m${text}\x1b[0m`; }
export function yellow(text) { return `\x1b[33m${text}\x1b[0m`; }
export function red(text) { return `\x1b[31m${text}\x1b[0m`; }
export function gray(text) { return `\x1b[90m${text}\x1b[0m`; }
