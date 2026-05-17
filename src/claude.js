import { PATHS } from './paths.js';
import { readJsonFile, writeJsonFile } from './utils.js';

export function patchClaudeSettings() {
  const settings = readJsonFile(PATHS.claudeSettings, {}) || {};

  settings.statusLine = {
    type: 'command',
    command: 'axisapi-statusline',
    padding: 0,
    refreshInterval: 30,
  };

  writeJsonFile(PATHS.claudeSettings, settings);
  return settings;
}

export function hasAxisStatusLine(settings) {
  return settings?.statusLine?.command === 'axisapi-statusline';
}
