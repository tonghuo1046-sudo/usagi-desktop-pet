const http = require('http');
const path = require('path');

const eventName = readArgValue('--event') || readArgValue('-Event') || 'Notification';
let stdin = '';

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  stdin += chunk;
});
process.stdin.on('end', () => {
  const payload = parseJson(stdin);
  const petEvent = createPetEvent(eventName, payload);
  sendEvent(petEvent).finally(() => process.exit(0));
});

function readArgValue(name) {
  const index = process.argv.findIndex((arg) => arg === name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function parseJson(text) {
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

function firstText(...values) {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return '';
}

function createPetEvent(hookEvent, payload) {
  const cwd = firstText(payload.cwd, payload.workspace, process.cwd());
  const sessionId = firstText(
    payload.session_id,
    payload.sessionId,
    process.env.CLAUDE_SESSION_ID,
    process.env.CLAUDECODE_SESSION_ID,
  );
  const taskKey = sessionId || cwd || 'default';
  const workspaceName = cwd ? path.basename(cwd) : '';
  const toolName = firstText(payload.tool_name, payload.toolName, payload.name);
  const message = firstText(
    payload.message,
    payload.prompt,
    payload.summary,
    payload.reason,
    payload.notification,
  );
  const mapped = mapHookEvent(hookEvent, toolName, message);

  return {
    source: 'claude-code',
    type: mapped.type,
    taskId: `claude-code:${taskKey}`,
    taskTitle: workspaceName ? `Claude Code CLI · ${workspaceName}` : 'Claude Code CLI',
    text: mapped.text,
    raw: {
      hookEvent,
      cwd,
      toolName,
    },
  };
}

function mapHookEvent(hookEvent, toolName, message) {
  switch (hookEvent) {
    case 'UserPromptSubmit':
      return { type: 'thinking', text: '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u6536\u5230\u65b0\u4efb\u52a1\u3002' };
    case 'PreToolUse':
      return {
        type: 'thinking',
        text: toolName
          ? `\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u6b63\u5728\u8c03\u7528\u5de5\u5177\uff1a${toolName}`
          : '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u6b63\u5728\u8c03\u7528\u5de5\u5177\u3002',
      };
    case 'PostToolUse':
      return {
        type: 'completed',
        text: toolName ? `${toolName} \u6267\u884c\u5b8c\u6210\u3002` : '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u5de5\u5177\u6267\u884c\u5b8c\u6210\u3002',
      };
    case 'PermissionRequest':
      return { type: 'waiting', text: '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u6b63\u5728\u7b49\u5f85\u4f60\u7684\u6743\u9650\u786e\u8ba4\u3002' };
    case 'Stop':
      return { type: 'completed', text: '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u4efb\u52a1\u5b8c\u6210\u3002' };
    case 'SubagentStop':
      return { type: 'completed', text: '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u5b50\u4efb\u52a1\u5b8c\u6210\u3002' };
    case 'Notification':
      return { type: 'message', text: message || '\u0043\u006c\u0061\u0075\u0064\u0065 \u0043\u006f\u0064\u0065 \u6709\u65b0\u901a\u77e5\u3002' };
    default:
      return { type: 'message', text: message || `Claude Code: ${hookEvent}` };
  }
}

function sendEvent(event) {
  const body = JSON.stringify(event);
  const host = process.env.USAGI_EVENT_HOST || '127.0.0.1';
  const port = Number(process.env.USAGI_EVENT_PORT || 47231);

  return new Promise((resolve) => {
    const req = http.request({
      host,
      port,
      path: '/events',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
      timeout: 1000,
    }, (res) => {
      res.resume();
      res.on('end', resolve);
    });
    req.on('error', resolve);
    req.on('timeout', () => {
      req.destroy();
      resolve();
    });
    req.end(body);
  });
}
