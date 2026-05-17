import { PATHS } from './paths.js';
import { detectAxisProvider } from './detect.js';
import { readAxisConfig, writeAxisConfig, maskConfig } from './config.js';
import { patchClaudeSettings, hasAxisStatusLine } from './claude.js';
import { getStatuslineInfo, clearCache } from './api.js';
import { renderStatusLine } from './render.js';
import {
  fileExists,
  green,
  red,
  yellow,
  gray,
  maskSecret,
  promptText,
  readJsonFile,
} from './utils.js';

async function ensureProvider(options = {}) {
  let provider = await detectAxisProvider(options);

  if (!provider && options.prompt !== false) {
    console.log(yellow('未自动检测到 AxisAPI Provider，请手动输入一次。'));
    const baseUrl = await promptText('AxisAPI Base URL', { defaultValue: options.baseUrl || 'https://axisapi.cn' });
    const apiKey = await promptText('AxisAPI API Key', { secret: true, defaultValue: options.apiKey || '' });
    const model = await promptText('默认模型，可留空', { defaultValue: options.model || '' });
    provider = { source: 'manual-prompt', baseUrl, apiKey, model };
  }

  if (!provider) {
    throw new Error('未检测到 AxisAPI Provider。请确认已在 CCSwitch 中配置 AxisAPI，或使用 --base-url 与 --api-key。');
  }

  return provider;
}

export async function initCommand(options = {}) {
  const provider = await ensureProvider(options);
  const config = writeAxisConfig(provider);
  patchClaudeSettings();

  console.log(green('AxisAPI StatusLine 初始化成功'));
  console.log('');
  console.log(`Provider Source: ${config.providerSource}`);
  console.log(`Base URL: ${config.baseUrl}`);
  console.log(`Model: ${config.model || '(未设置)'}`);
  console.log(`API Key: ${maskSecret(config.apiKey)}`);
  console.log('');
  console.log(`已写入配置: ${PATHS.axisConfig}`);
  console.log(`已写入 Claude Code statusLine: ${PATHS.claudeSettings}`);
  console.log('');
  console.log('现在重新打开 Claude Code，即可显示 AxisAPI 状态栏。');
}

export async function syncCommand(options = {}) {
  const provider = await ensureProvider(options);
  const config = writeAxisConfig(provider);
  console.log(green('AxisAPI Provider 同步成功'));
  console.log(`Source: ${config.providerSource}`);
  console.log(`Base URL: ${config.baseUrl}`);
  console.log(`API Key: ${maskSecret(config.apiKey)}`);
}

export async function doctorCommand() {
  const checks = [];
  const axisConfig = readAxisConfig();
  const claudeSettings = readJsonFile(PATHS.claudeSettings, null);

  checks.push(['AxisAPI 配置文件', fileExists(PATHS.axisConfig), PATHS.axisConfig]);
  checks.push(['Claude settings.json', fileExists(PATHS.claudeSettings), PATHS.claudeSettings]);
  checks.push(['Claude statusLine 指向 axisapi-statusline', hasAxisStatusLine(claudeSettings), '']);
  checks.push(['CCSwitch 数据库存在', fileExists(PATHS.ccSwitchDb), PATHS.ccSwitchDb]);

  for (const [name, ok, detail] of checks) {
    console.log(`${ok ? green('✓') : red('✗')} ${name}${detail ? gray(` ${detail}`) : ''}`);
  }

  if (axisConfig) {
    console.log('');
    console.log('当前 AxisAPI 配置：');
    console.log(JSON.stringify(maskConfig(axisConfig), null, 2));
  }

  if (axisConfig?.apiKey && axisConfig?.baseUrl) {
    console.log('');
    process.stdout.write('API 连通性检查: ');
    const info = await getStatuslineInfo(axisConfig, { force: true });
    if (info) {
      console.log(green('成功'));
    } else {
      console.log(red('失败'));
    }
  }

  console.log('');
  console.log('如果 Claude Code 中未显示状态栏，请执行：axisapi-statusline init');
}

export async function showConfigCommand() {
  const config = readAxisConfig();
  if (!config) {
    console.log(yellow('未找到 AxisAPI 状态栏配置，请先执行：axisapi-statusline init'));
    return;
  }
  console.log(JSON.stringify(maskConfig(config), null, 2));
}

export async function clearCacheCommand() {
  clearCache();
  console.log(green('缓存已清理'));
}

export async function renderCommand() {
  await renderStatusLine();
}
