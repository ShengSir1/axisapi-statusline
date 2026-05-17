import { getStatuslineInfo } from './api.js';
import { readAxisConfig } from './config.js';
import {
  formatCurrency,
  readStdinJson,
  safeJoin,
  shortModelName,
  isLocalProxy,
} from './utils.js';

function modelFromClaudeInput(input, config) {
  return (
    input?.model?.display_name ||
    input?.model?.id ||
    input?.model ||
    config?.model ||
    ''
  );
}

function contextFromClaudeInput(input) {
  const used = input?.context_window?.used_percentage ?? input?.context?.used_percentage;
  const num = Number(used);
  if (!Number.isFinite(num) || num <= 0) return '';
  return `${Math.round(num)}%`;
}

export async function renderStatusLine() {
  const input = await readStdinJson();
  const config = readAxisConfig();

  const rawModel = modelFromClaudeInput(input, config);
  const model = shortModelName(rawModel);
  const context = contextFromClaudeInput(input);
  const viaProxy = isLocalProxy(process.env.ANTHROPIC_BASE_URL) ? 'via CCSwitch' : '';

  if (!config) {
    console.log(safeJoin(['AxisAPI', model, context, '未初始化']));
    return;
  }

  const info = await getStatuslineInfo(config);

  if (!info) {
    console.log(safeJoin(['AxisAPI', model, context, viaProxy]));
    return;
  }

  const platform = info.platform || config.platform || 'AxisAPI';
  const currency = info.currency || 'CNY';
  const balance = formatCurrency(info.balance, currency);
  const today = formatCurrency(info.todayCost ?? info.today_cost, currency);
  const channel = info.channel || info.provider || '';
  const displayModel = info.modelDisplayName || info.model_display_name || model;

  console.log(
    safeJoin([
      balance ? `${platform} ${balance}` : platform,
      today ? `今日 ${today}` : '',
      channel,
      displayModel,
      context,
      viaProxy,
    ])
  );
}
