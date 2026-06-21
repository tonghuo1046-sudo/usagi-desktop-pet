# Architecture

## Goal

Build a standalone desktop pet that can sit on the Windows desktop, animate independently, and surface messages from developer tools.

The pet app should not depend on the Codex custom-pet runtime. It can reuse Codex pet assets, but it owns its own window, animation playback, event queue, and adapters.

## Runtime Shape

```text
Tool sources
  Codex Desktop logs/sessions
  Codex CLI wrapper
  Claude Code wrapper
  Manual/mock events
        |
        v
Adapters normalize events
        |
        v
Main-process event bus
        |
        v
Preload IPC bridge
        |
        v
Renderer pet state machine
        |
        v
Transparent pet window + bubble
```

## Main Process

Responsibilities:

- Create a frameless transparent always-on-top window.
- Keep the window draggable and optionally click-through later.
- Own the adapter lifecycle.
- Normalize adapter messages through one event bus.
- Forward pet events to the renderer over IPC.
- Provide a tray/menu later for quit, hide, resize, and settings.

## Renderer

Responsibilities:

- Render the sprite sheet at a selected scale.
- Play animation states by row and frame count.
- Show message bubbles.
- Replace the current bubble when the selected task receives a newer event.
- Let users dismiss the current bubble.
- Keep a compact task panel so concurrent tasks remain visible.
- Let users adjust pet size locally.
- Decide temporary state transitions:
  - `thinking` -> `running`
  - `waiting` -> `waiting`
  - `completed` -> `waving` or `jumping`
  - `failed` -> `failed`
  - no event -> `idle`

## Adapters

Adapters are source-specific. They must output only normalized pet events.

Planned adapters:

- `mockAdapter`: emits fake events for UI testing.
- `processWrapperAdapter`: runs a command and converts stdout/stderr to events.
- `codexDesktopAdapter`: watches Codex local state/log/session files.
- `codexCliAdapter`: uses the wrapper adapter to launch `codex`.
- `claudeCodeAdapter`: uses the wrapper adapter to launch Claude Code.

MVP default:

- Only `mockAdapter` is enabled by default.
- Tool adapters are present but disabled until the exact local command paths and preferred workflow are confirmed.

## Asset Contract

Codex pet spritesheet:

- Cell size: `192x208`
- Atlas size: `1536x1872`
- Rows:
  - `idle`: 6 frames
  - `running-right`: 8 frames
  - `running-left`: 8 frames
  - `waving`: 4 frames
  - `jumping`: 5 frames
  - `failed`: 8 frames
  - `waiting`: 6 frames
  - `running`: 6 frames
  - `review`: 6 frames

The renderer treats unused cells as blank.
