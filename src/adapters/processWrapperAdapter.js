const { spawn } = require('child_process');
const { PET_EVENT_TYPES, createPetEvent } = require('../shared/events');

function classifyOutput(text) {
  const normalized = text.toLowerCase();
  if (normalized.includes('error') || normalized.includes('failed') || normalized.includes('exception')) {
    return PET_EVENT_TYPES.FAILED;
  }
  if (normalized.includes('approve') || normalized.includes('confirm') || normalized.includes('permission')) {
    return PET_EVENT_TYPES.WAITING;
  }
  if (normalized.includes('review') || normalized.includes('diff')) {
    return PET_EVENT_TYPES.REVIEW;
  }
  return PET_EVENT_TYPES.THINKING;
}

function startProcessWrapperAdapter(bus, options) {
  const { source, command, args = [], cwd = process.cwd(), taskId, taskTitle } = options;
  const child = spawn(command, args, {
    cwd,
    shell: true,
    windowsHide: true,
  });

  bus.publish(createPetEvent({
    source,
    type: PET_EVENT_TYPES.THINKING,
    text: `${source} 已启动。`,
    taskId,
    taskTitle,
  }));

  const onData = (chunk) => {
    const text = chunk.toString().trim();
    if (!text) return;
    bus.publish(createPetEvent({
      source,
      type: classifyOutput(text),
      text: text.length > 80 ? `${text.slice(0, 77)}...` : text,
      taskId,
      taskTitle,
      raw: { text },
    }));
  };

  child.stdout.on('data', onData);
  child.stderr.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (!text) return;
    bus.publish(createPetEvent({
      source,
      type: PET_EVENT_TYPES.FAILED,
      severity: 'error',
      text: text.length > 80 ? `${text.slice(0, 77)}...` : text,
      taskId,
      taskTitle,
      raw: { text },
    }));
  });

  child.on('exit', (code) => {
    bus.publish(createPetEvent({
      source,
      type: code === 0 ? PET_EVENT_TYPES.COMPLETED : PET_EVENT_TYPES.FAILED,
      severity: code === 0 ? 'success' : 'error',
      text: code === 0 ? `${source} 已完成。` : `${source} 退出码 ${code}。`,
      taskId,
      taskTitle,
      raw: { code },
    }));
  });

  return () => {
    if (!child.killed) child.kill();
  };
}

module.exports = {
  startProcessWrapperAdapter,
};
