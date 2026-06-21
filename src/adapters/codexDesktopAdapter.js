const fs = require('fs');
const path = require('path');
const { PET_EVENT_TYPES, PET_SOURCES, createPetEvent } = require('../shared/events');

const SESSION_ROOT_PARTS = ['sessions'];
const DESKTOP_TASK_ID = 'codex-desktop:current';
const DESKTOP_TASK_TITLE = '\u0043\u006f\u0064\u0065\u0078 \u684c\u9762\u7aef \u0041\u0070\u0070';
const CLI_ACTIVE_SUPPRESS_MS = 30 * 60 * 1000;
const CLI_EXIT_SUPPRESS_MS = 5000;

function startCodexDesktopAdapter(bus, options = {}) {
  const codexHome = options.codexHome || path.join(process.env.USERPROFILE || process.env.HOME || '', '.codex');
  const sessionRoot = path.join(codexHome, ...SESSION_ROOT_PARTS);
  const state = {
    activeFile: null,
    offset: 0,
    buffer: '',
    activeCli: null,
  };

  const unsubscribeCliGuard = bus.subscribe((event) => {
    if (!event || event.source !== PET_SOURCES.CODEX_CLI) return;
    const duration = event.type === PET_EVENT_TYPES.COMPLETED || event.type === PET_EVENT_TYPES.FAILED
      ? CLI_EXIT_SUPPRESS_MS
      : CLI_ACTIVE_SUPPRESS_MS;
    state.activeCli = {
      taskId: event.taskId,
      taskTitle: event.taskTitle || 'Codex CLI',
      until: Date.now() + duration,
    };
  });

  function publish(type, text, raw = {}) {
    const activeCli = getActiveCli();
    bus.publish(createPetEvent({
      source: activeCli ? PET_SOURCES.CODEX_CLI : PET_SOURCES.CODEX_DESKTOP,
      type,
      text,
      severity: type === PET_EVENT_TYPES.FAILED ? 'error' : 'info',
      taskId: activeCli ? activeCli.taskId : DESKTOP_TASK_ID,
      taskTitle: activeCli ? activeCli.taskTitle : DESKTOP_TASK_TITLE,
      raw,
    }));
  }

  function getActiveCli() {
    if (!state.activeCli) return null;
    if (Date.now() > state.activeCli.until) {
      state.activeCli = null;
      return null;
    }
    return state.activeCli;
  }

  function findLatestSessionFile() {
    const candidates = [];
    walkJsonl(sessionRoot, candidates);
    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return candidates[0] ? candidates[0].file : null;
  }

  function attachLatestFile() {
    const latest = findLatestSessionFile();
    if (!latest || latest === state.activeFile) return;
    state.activeFile = latest;
    state.offset = safeStatSize(latest);
    state.buffer = '';
    publish(PET_EVENT_TYPES.MESSAGE, '\u5df2\u8fde\u63a5 Codex \u684c\u9762\u7aef App\uff0c\u6b63\u5728\u76d1\u542c\u65b0\u4e8b\u4ef6\u3002', { file: latest });
  }

  function poll() {
    attachLatestFile();
    if (!state.activeFile) return;

    const size = safeStatSize(state.activeFile);
    if (size < state.offset) {
      state.offset = size;
      state.buffer = '';
      return;
    }
    if (size === state.offset) return;

    const stream = fs.createReadStream(state.activeFile, {
      encoding: 'utf8',
      start: state.offset,
      end: size - 1,
    });
    state.offset = size;
    stream.on('data', (chunk) => {
      state.buffer += chunk;
      const lines = state.buffer.split(/\r?\n/);
      state.buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        handleLine(line);
      }
    });
  }

  function handleLine(line) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      return;
    }

    const event = classifyCodexEntry(entry, line);
    if (!event) return;
    publish(event.type, event.text, entry);
  }

  attachLatestFile();
  const timer = setInterval(poll, 1500);
  return () => {
    clearInterval(timer);
    unsubscribeCliGuard();
  };
}

function walkJsonl(dir, out) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkJsonl(fullPath, out);
    } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      try {
        const stat = fs.statSync(fullPath);
        out.push({ file: fullPath, mtimeMs: stat.mtimeMs });
      } catch {
        // Ignore files being rotated or temporarily locked.
      }
    }
  }
}

function safeStatSize(file) {
  try {
    return fs.statSync(file).size;
  } catch {
    return 0;
  }
}

function classifyCodexEntry(entry, rawLine = '') {
  const payload = entry && entry.payload;
  if (!payload) return null;

  const payloadType = String(payload.type || '');
  const payloadName = String(payload.name || '');
  const payloadStatus = String(payload.status || '');
  const haystack = `${rawLine}\n${JSON.stringify(payload)}`.toLowerCase();

  if (isPermissionRequest(haystack, payloadType, payloadName)) {
    return {
      type: PET_EVENT_TYPES.WAITING,
      text: 'Codex \u6b63\u5728\u7b49\u5f85\u4f60\u7684\u6743\u9650\u786e\u8ba4\u3002',
    };
  }

  if (entry.type === 'response_item' && payloadType === 'function_call') {
    return {
      type: PET_EVENT_TYPES.THINKING,
      text: `\u6b63\u5728\u8c03\u7528\u5de5\u5177\uff1a${payload.name || 'tool'}`,
    };
  }

  if (entry.type === 'response_item' && payloadType === 'custom_tool_call') {
    if (/completed/i.test(payloadStatus)) {
      return {
        type: PET_EVENT_TYPES.COMPLETED,
        text: `${payload.name || '\u5de5\u5177'} \u6267\u884c\u5b8c\u6210\u3002`,
      };
    }
    return {
      type: PET_EVENT_TYPES.THINKING,
      text: `\u6b63\u5728\u6267\u884c\uff1a${payload.name || '\u5de5\u5177'}`,
    };
  }

  if (entry.type === 'response_item' && payloadType === 'function_call_output') {
    const failed = typeof payload.output === 'string' && /exited with code [1-9]|error|failed/i.test(payload.output);
    return {
      type: failed ? PET_EVENT_TYPES.FAILED : PET_EVENT_TYPES.COMPLETED,
      text: failed ? '\u5de5\u5177\u6267\u884c\u5931\u8d25\uff0c\u8bf7\u770b Codex \u8f93\u51fa\u3002' : '\u5de5\u5177\u6267\u884c\u5b8c\u6210\u3002',
    };
  }

  if (entry.type === 'event_msg' && payloadType === 'agent_message') {
    const message = cleanMessage(payload.message || '');
    if (!message) return null;
    return {
      type: PET_EVENT_TYPES.MESSAGE,
      text: shortMessage(message),
    };
  }

  if (entry.type === 'response_item' && payloadType === 'message' && payload.role === 'assistant') {
    const text = extractMessageText(payload);
    if (!text) return null;
    return {
      type: PET_EVENT_TYPES.MESSAGE,
      text: shortMessage(text),
    };
  }

  return null;
}

function isPermissionRequest(haystack, payloadType, payloadName) {
  const marker = `${payloadType} ${payloadName}`.toLowerCase();
  return (
    /permissionrequest|permission_request|approval_request|approval-request/.test(haystack)
    || /sandbox_permissions["']?\s*:\s*["']?require_escalated/.test(haystack)
    || /request approval|waiting for approval|requires approval|permission required/.test(haystack)
    || /approval|permission/.test(marker)
  );
}

function extractMessageText(payload) {
  const content = Array.isArray(payload.content) ? payload.content : [];
  const item = content.find((part) => part && (part.text || part.type === 'output_text'));
  return cleanMessage((item && (item.text || item.output_text || partText(item))) || '');
}

function partText(part) {
  return typeof part === 'object' && typeof part.text === 'string' ? part.text : '';
}

function shortMessage(message) {
  return message.length > 80 ? `${message.slice(0, 77)}...` : message;
}

function cleanMessage(message) {
  return String(message)
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = {
  startCodexDesktopAdapter,
};
