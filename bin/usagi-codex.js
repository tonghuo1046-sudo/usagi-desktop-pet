#!/usr/bin/env node
const { runWrappedTool } = require('../src/wrappers/runWrappedTool');

runWrappedTool({
  source: 'codex-cli',
  command: process.env.USAGI_CODEX_COMMAND || 'codex',
  args: process.argv.slice(2),
  taskTitlePrefix: 'Codex CLI',
});
