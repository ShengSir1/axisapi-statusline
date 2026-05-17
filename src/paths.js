import os from 'node:os';
import path from 'node:path';

export function homePath(...parts) {
  return path.join(os.homedir(), ...parts);
}

export const PATHS = {
  claudeDir: homePath('.claude'),
  claudeSettings: homePath('.claude', 'settings.json'),
  axisDir: homePath('.axisapi'),
  axisConfig: homePath('.axisapi', 'statusline.json'),
  axisCache: homePath('.axisapi', 'cache.json'),
  ccSwitchDir: homePath('.cc-switch'),
  ccSwitchDb: homePath('.cc-switch', 'cc-switch.db'),
  ccSwitchSettings: homePath('.cc-switch', 'settings.json'),
  ccSwitchLegacyConfig: homePath('.cc-switch', 'config.json'),
};
