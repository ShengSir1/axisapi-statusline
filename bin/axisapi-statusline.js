#!/usr/bin/env node
import { Command } from 'commander';
import {
  initCommand,
  syncCommand,
  doctorCommand,
  renderCommand,
  showConfigCommand,
  clearCacheCommand,
} from '../src/commands.js';

const program = new Command();

program
  .name('axisapi-statusline')
  .description('AxisAPI statusline for Claude Code')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize AxisAPI statusline for Claude Code')
  .option('--base-url <url>', 'AxisAPI base URL, e.g. https://axisapi.cn')
  .option('--api-key <key>', 'AxisAPI API key')
  .option('--model <model>', 'default model name')
  .option('--no-prompt', 'do not prompt when provider is not detected')
  .action(initCommand);

program
  .command('sync')
  .description('Sync AxisAPI provider from environment / Claude Code / CCSwitch into local statusline config')
  .option('--base-url <url>', 'AxisAPI base URL')
  .option('--api-key <key>', 'AxisAPI API key')
  .option('--model <model>', 'default model name')
  .option('--no-prompt', 'do not prompt when provider is not detected')
  .action(syncCommand);

program
  .command('doctor')
  .description('Check AxisAPI statusline installation and API connectivity')
  .action(doctorCommand);

program
  .command('config')
  .description('Show current local AxisAPI statusline config, masking secrets')
  .action(showConfigCommand);

program
  .command('clear-cache')
  .description('Clear local statusline API cache')
  .action(clearCacheCommand);

// When called by Claude Code statusLine, it usually invokes the binary with no args.
if (process.argv.length <= 2) {
  await renderCommand();
} else {
  await program.parseAsync(process.argv);
}
