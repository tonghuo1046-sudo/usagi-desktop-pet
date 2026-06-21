const { PET_EVENT_TYPES, PET_SOURCES, createPetEvent } = require('../shared/events');

function startMockAdapter(bus) {
  const demo = [
    ['codex:desktop:1', 'Codex 桌面任务', PET_EVENT_TYPES.MESSAGE, 'Usagi 已经醒啦。'],
    ['codex:cli:1', 'CLI 生成任务', PET_EVENT_TYPES.THINKING, 'Codex CLI 正在处理任务。'],
    ['claude:code:1', 'Claude Code 修复', PET_EVENT_TYPES.THINKING, 'Claude Code 正在阅读文件。'],
    ['codex:cli:1', 'CLI 生成任务', PET_EVENT_TYPES.WAITING, 'Codex CLI 需要你确认一下。'],
    ['claude:code:1', 'Claude Code 修复', PET_EVENT_TYPES.REVIEW, 'Claude Code 有结果可以检查了。'],
    ['codex:desktop:1', 'Codex 桌面任务', PET_EVENT_TYPES.COMPLETED, 'Codex 桌面任务完成。'],
    ['codex:cli:1', 'CLI 生成任务', PET_EVENT_TYPES.FAILED, 'CLI 有一步失败了，看看日志吧。'],
  ];

  let index = 0;
  const timer = setInterval(() => {
    const [taskId, taskTitle, type, text] = demo[index % demo.length];
    bus.publish(createPetEvent({
      source: PET_SOURCES.MOCK,
      type,
      text,
      taskId,
      taskTitle,
      severity: type === PET_EVENT_TYPES.FAILED ? 'error' : 'info',
    }));
    index += 1;
  }, 7000);

  return () => clearInterval(timer);
}

module.exports = {
  startMockAdapter,
};
