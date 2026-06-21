const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const electronExe = require('electron');
const electronDist = path.dirname(electronExe);
const stamp = new Date()
  .toISOString()
  .replace(/[-:]/g, '')
  .replace(/\..+$/, '')
  .replace('T', '-');
const outDir = path.join(root, 'dist', `usagi-desktop-pet-portable-${stamp}`);
const appDir = path.join(outDir, 'resources', 'app');

const appEntries = [
  'assets',
  'bin',
  'docs',
  'scripts',
  'src',
  'README.md',
  'package.json',
];

function copyEntry(entry) {
  const from = path.join(root, entry);
  const to = path.join(appDir, entry);
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, to, { recursive: true });
}

fs.mkdirSync(appDir, { recursive: true });
fs.cpSync(electronDist, outDir, { recursive: true });

for (const entry of appEntries) {
  copyEntry(entry);
}

const originalExe = path.join(outDir, 'electron.exe');
const targetExe = path.join(outDir, 'UsagiDesktopPet.exe');
if (fs.existsSync(originalExe)) {
  fs.renameSync(originalExe, targetExe);
}

fs.writeFileSync(
  path.join(outDir, 'usagi-codex.cmd'),
  '@echo off\r\nnode "%~dp0resources\\app\\bin\\usagi-codex.js" %*\r\n',
);
fs.writeFileSync(
  path.join(outDir, 'usagi-claude.cmd'),
  '@echo off\r\nnode "%~dp0resources\\app\\bin\\usagi-claude.js" %*\r\n',
);

console.log(outDir);
