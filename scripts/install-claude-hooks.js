const fs = require('fs');
const path = require('path');

const claudeDir = path.join(process.env.USERPROFILE || process.env.HOME || '', '.claude');
const settingsPath = path.join(claudeDir, 'settings.json');
const hookScript = path.join(__dirname, 'usagi-claude-hook.js');
const events = [
  'UserPromptSubmit',
  'PreToolUse',
  'PostToolUse',
  'PermissionRequest',
  'Notification',
  'Stop',
  'SubagentStop',
];

function readSettings() {
  if (!fs.existsSync(settingsPath)) return {};
  return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
}

function commandFor(event) {
  return `node "${hookScript}" --event ${event}`;
}

const settings = readSettings();
settings.hooks = settings.hooks || {};

for (const event of events) {
  const command = commandFor(event);
  const entries = (Array.isArray(settings.hooks[event]) ? settings.hooks[event] : [])
    .map((entry) => ({
      ...entry,
      hooks: Array.isArray(entry.hooks)
        ? entry.hooks.filter((hook) => !String(hook && hook.command || '').includes('usagi-claude-hook.ps1'))
        : entry.hooks,
    }))
    .filter((entry) => !Array.isArray(entry.hooks) || entry.hooks.length > 0);
  const alreadyInstalled = entries.some((entry) => (
    Array.isArray(entry.hooks)
    && entry.hooks.some((hook) => hook && hook.type === 'command' && hook.command === command)
  ));
  if (!alreadyInstalled) {
    entries.push({
      hooks: [
        {
          type: 'command',
          command,
        },
      ],
    });
  }
  settings.hooks[event] = entries;
}

const backupPath = `${settingsPath}.usagi-bak-${Date.now()}`;
if (fs.existsSync(settingsPath)) {
  fs.copyFileSync(settingsPath, backupPath);
}
fs.writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');

console.log(`Installed Usagi Claude hooks in ${settingsPath}`);
console.log(`Backup: ${backupPath}`);
