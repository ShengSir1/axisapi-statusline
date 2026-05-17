#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const targets = [
  path.join(root, 'bin', 'axisapi-statusline.js'),
  ...fs
    .readdirSync(path.join(root, 'src'))
    .filter((name) => name.endsWith('.js'))
    .sort()
    .map((name) => path.join(root, 'src', name)),
];

for (const file of targets) {
  const relative = path.relative(root, file);
  console.log(`Checking ${relative}`);
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
