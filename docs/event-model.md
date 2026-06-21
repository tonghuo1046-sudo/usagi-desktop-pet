# Event Model

All integrations emit the same normalized event shape.

```js
{
  id: "evt_...",
  taskId: "codex-cli:session-123",
  taskTitle: "Generate desktop pet",
  source: "mock" | "codex-desktop" | "codex-cli" | "claude-code",
  type: "message" | "thinking" | "waiting" | "completed" | "failed" | "review",
  text: "Short message shown in the bubble.",
  severity: "info" | "success" | "warning" | "error",
  createdAt: 1780000000000,
  raw: {}
}
```

## State Mapping

```text
message   -> waving
thinking  -> running
waiting   -> waiting
completed -> jumping, then waving
failed    -> failed
review    -> review
```

## Source Strategy

### Codex Desktop

First version watches the newest rollout JSONL file under:

- `%USERPROFILE%\.codex\sessions`

It starts at the end of the current newest file, then reads appended JSONL lines. This is read-only and avoids touching large sqlite files.

### Codex CLI

Recommended MVP strategy:

- Use `usagi-codex` as a wrapper command.
- It launches the real `codex` command as a child process.
- It mirrors stdout/stderr to the terminal and sends normalized events to the pet app's local event server.
- It emits:
  - `thinking` when output starts streaming.
  - `waiting` when approval/input keywords appear.
  - `failed` on non-zero exit or error text.
  - `completed` on clean exit.

### Claude Code

Use `usagi-claude` as a wrapper command. It launches the real `claude` command and sends normalized events to the same local event server. Deep log parsing can come later.
