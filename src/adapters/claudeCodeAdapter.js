const { PET_SOURCES } = require('../shared/events');
const { startProcessWrapperAdapter } = require('./processWrapperAdapter');

function startClaudeCodeAdapter(bus, options = {}) {
  return startProcessWrapperAdapter(bus, {
    source: PET_SOURCES.CLAUDE_CODE,
    command: options.command || 'claude',
    args: options.args || [],
    cwd: options.cwd || process.cwd(),
    taskId: options.taskId || 'claude-code:default',
    taskTitle: options.taskTitle || 'Claude Code',
  });
}

module.exports = {
  startClaudeCodeAdapter,
};
