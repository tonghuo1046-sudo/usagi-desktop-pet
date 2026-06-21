# Usagi Desktop Pet

Standalone desktop pet prototype for Windows.

This project is separate from Codex custom pets. It reuses the `Usagi Codex` spritesheet, runs as its own transparent desktop window, and is designed to react to events from Codex Desktop, Codex CLI, and Claude Code.

## MVP Scope

- Transparent always-on-top desktop pet window.
- Sprite animation using `assets/pets/usagi-codex/spritesheet.webp`.
- Speech bubble and event queue.
- Mock event adapter for testing.
- Process-wrapper adapter design for Codex CLI and Claude Code.
- Placeholder adapters for future Codex Desktop log/session monitoring.

## Run

Install Electron dependencies first:

```powershell
cd D:\playwrighttec\desktop-pet
npm install
npm start
```

The app listens for local events at `http://127.0.0.1:47231/events`.

## Wrapper Commands

Use these wrappers when you want CLI activity to appear in Usagi:

```powershell
node .\bin\usagi-codex.js
node .\bin\usagi-claude.js
```

They do not replace your original `codex` or `claude` commands. They launch the real tools and forward task status to the pet.

## Package Layout

```text
desktop-pet/
  assets/pets/usagi-codex/
    pet.json
    spritesheet.webp
  docs/
    architecture.md
    event-model.md
  src/
    adapters/
    main/
    preload/
    renderer/
    shared/
```
