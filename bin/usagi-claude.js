#!/usr/bin/env node
const { runWrappedTool } = require('../src/wrappers/runWrappedTool');

runWrappedTool({
  source: 'claude-code',
  command: process.env.USAGI_CLAUDE_COMMAND || 'claude',
  args: process.argv.slice(2),
  taskTitlePrefix: 'Claude Code CLI',
});
