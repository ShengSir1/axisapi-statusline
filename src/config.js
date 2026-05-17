import { PATHS } from './paths.js';
import { readJsonFile, writeJsonFile, maskSecret } from './utils.js';

export function readAxisConfig() {
  return readJsonFile(PATHS.axisConfig, null);
}

export function writeAxisConfig(provider) {
  const old = readAxisConfig() || {};
  const config = {
    platform: 'AxisAPI',
    baseUrl: provider.baseUrl || old.baseUrl || 'https://axisapi.cn',
    apiKey: provider.apiKey || old.apiKey || '',
    model: provider.model || old.model || '',
    providerSource: provider.source || old.providerSource || 'manual',
    cacheSeconds: Number(provider.cacheSeconds ?? old.cacheSeconds ?? 30),
    timeoutMs: Number(provider.timeoutMs ?? old.timeoutMs ?? 1200),
    endpointPath: provider.endpointPath || old.endpointPath || '/api/statusline/me',
    updatedAt: new Date().toISOString(),
  };
  writeJsonFile(PATHS.axisConfig, config, { mode: 0o600 });
  return config;
}

export function maskConfig(config) {
  if (!config) return null;
  return {
    ...config,
    apiKey: maskSecret(config.apiKey),
  };
}
