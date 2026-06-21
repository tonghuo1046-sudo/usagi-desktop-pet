const { spawn } = require('child_process');
const { sendPetEvent } = require('./eventClient');

async function runWrappedTool(options) {
  const { source, command, args, taskTitlePrefix } = options;
  const cwd = process.cwd();
  const taskId = `${source}:${cwd}:${Date.now()}`;
  const taskTitle = taskTitlePrefix;

  await sendPetEvent({
    source,
    type: 'thinking',
    taskId,
    taskTitle,
    text: `${taskTitlePrefix} 已启动。`,
  }, { timeoutMs: 500 });

  const child = spawn(command, args, {
    cwd,
    shell: true,
    stdio: 'inherit',
    windowsHide: false,
  });

  child.on('error', async (error) => {
    await sendPetEvent({
      source,
      type: 'failed',
      taskId,
      taskTitle,
      text: `${taskTitlePrefix} 启动失败：${error.message}`,
    }, { timeoutMs: 1000 });
    process.exitCode = 1;
  });

  child.on('exit', async (code, signal) => {
    const ok = code === 0;
    await sendPetEvent({
      source,
      type: ok ? 'completed' : 'failed',
      taskId,
      taskTitle,
      text: ok
        ? `${taskTitlePrefix} 已完成。`
        : `${taskTitlePrefix} 已退出：${signal || `code ${code}`}`,
    }, { timeoutMs: 1000 });
    process.exit(code == null ? 1 : code);
  });
}

module.exports = {
  runWrappedTool,
};
