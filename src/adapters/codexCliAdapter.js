const { PET_SOURCES } = require('../shared/events');
const { startProcessWrapperAdapter } = require('./processWrapperAdapter');

function startCodexCliAdapter(bus, options = {}) {
  return startProcessWrapperAdapter(bus, {
    source: PET_SOURCES.CODEX_CLI,
    command: options.command || 'codex',
    args: options.args || [],
    cwd: options.cwd || process.cwd(),
    taskId: options.taskId || 'codex-cli:default',
    taskTitle: options.taskTitle || 'Codex CLI',
  });
}

module.exports = {
  startCodexCliAdapter,
};
