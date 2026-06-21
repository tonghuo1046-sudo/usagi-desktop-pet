const PET_EVENT_TYPES = Object.freeze({
  MESSAGE: 'message',
  THINKING: 'thinking',
  WAITING: 'waiting',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REVIEW: 'review',
});

const PET_SOURCES = Object.freeze({
  MOCK: 'mock',
  CODEX_DESKTOP: 'codex-desktop',
  CODEX_CLI: 'codex-cli',
  CLAUDE_CODE: 'claude-code',
});

function createPetEvent({ source, type, text, severity = 'info', taskId, taskTitle, raw = {} }) {
  return {
    id: `evt_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    taskId: taskId || `${source}:default`,
    taskTitle: taskTitle || source,
    source,
    type,
    text,
    severity,
    raw,
    createdAt: Date.now(),
  };
}

module.exports = {
  PET_EVENT_TYPES,
  PET_SOURCES,
  createPetEvent,
};
