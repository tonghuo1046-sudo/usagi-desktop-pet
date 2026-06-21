const CELL_WIDTH = 192;
const CELL_HEIGHT = 208;

const STATES = {
  idle: { row: 0, frames: 6, fps: 3 },
  'running-right': { row: 1, frames: 8, fps: 8 },
  'running-left': { row: 2, frames: 8, fps: 8 },
  waving: { row: 3, frames: 4, fps: 5 },
  jumping: { row: 4, frames: 5, fps: 7 },
  failed: { row: 5, frames: 8, fps: 5 },
  waiting: { row: 6, frames: 6, fps: 4 },
  running: { row: 7, frames: 6, fps: 7 },
  review: { row: 8, frames: 6, fps: 4 },
};

const EVENT_TO_STATE = {
  message: 'waving',
  thinking: 'running',
  waiting: 'waiting',
  completed: 'jumping',
  failed: 'failed',
  review: 'review',
};

const pet = document.querySelector('#pet');
const bubble = document.querySelector('#bubble');
const bubbleSource = document.querySelector('#bubble-source');
const bubbleText = document.querySelector('#bubble-text');
const bubbleDismiss = document.querySelector('#bubble-dismiss');
const taskList = document.querySelector('#task-list');
const sizeDown = document.querySelector('#size-down');
const sizeUp = document.querySelector('#size-up');

let stateName = 'idle';
let frame = 0;
let lastFrameAt = 0;
let stateUntil = 0;
let activeTaskId = null;
let bubbleDismissedTaskId = null;
const DEFAULT_PET_SCALE = 0.61;
const PET_SCALE_STORAGE_KEY = 'petScale.v2';
let petScale = Number(window.localStorage.getItem(PET_SCALE_STORAGE_KEY) || DEFAULT_PET_SCALE);
const tasks = new Map();

function sourceLabel(source) {
  const labels = {
    mock: 'Mock',
    'codex-desktop': '\u0043\u006f\u0064\u0065\u0078 \u684c\u9762\u7aef',
    'codex-cli': 'Codex CLI',
    'claude-code': 'Claude Code CLI',
  };
  return labels[source] || source || 'Pet';
}

function setState(nextState, durationMs = 0) {
  if (!STATES[nextState]) return;
  if (stateName !== nextState) {
    stateName = nextState;
    frame = 0;
    lastFrameAt = 0;
  }
  stateUntil = durationMs ? Date.now() + durationMs : 0;
}

function setPetScale(nextScale) {
  petScale = Math.max(0.45, Math.min(1.25, nextScale));
  pet.style.transform = `translateX(-50%) scale(${petScale})`;
  document.documentElement.style.setProperty('--bubble-bottom', `${30 + CELL_HEIGHT * petScale}px`);
  window.localStorage.setItem(PET_SCALE_STORAGE_KEY, String(petScale));
}

function showBubble(task, options = {}) {
  if (!task || !task.text || (!options.force && bubbleDismissedTaskId === task.id)) {
    bubble.hidden = true;
    return;
  }
  bubbleSource.textContent = `${sourceLabel(task.source)} · ${task.title}`;
  bubbleText.textContent = task.text;
  bubble.hidden = false;
}

function upsertTask(event) {
  const id = event.taskId || `${event.source}:default`;
  const existing = tasks.get(id) || {};
  const task = {
    id,
    title: event.taskTitle || existing.title || sourceLabel(event.source),
    source: event.source || existing.source || 'mock',
    status: event.type || existing.status || 'message',
    text: shouldKeepExistingText(event, existing) ? existing.text : event.text || existing.text || '',
    lastEventText: event.text || '',
    severity: event.severity || existing.severity || 'info',
    updatedAt: Date.now(),
  };
  tasks.set(id, task);
  activeTaskId = id;
  bubbleDismissedTaskId = null;
  return task;
}

function shouldKeepExistingText(event, existing) {
  if (!existing || !existing.text) return false;
  if (event.type !== 'completed' && event.type !== 'failed') return false;
  const text = String(event.text || '');
  return /\u5df2\u5b8c\u6210|\u5df2\u9000\u51fa|\u9000\u51fa|completed|exited/i.test(text);
}

function renderTasks() {
  const sorted = [...tasks.values()]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 4);
  taskList.replaceChildren();
  for (const task of sorted) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `task-chip${task.id === activeTaskId ? ' active' : ''}`;
    button.dataset.taskId = task.id;
    button.dataset.status = task.status;

    const dot = document.createElement('span');
    dot.className = 'task-status-dot';
    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    button.append(dot, title);
    taskList.append(button);
  }
}

function handlePetEvent(event) {
  const task = upsertTask(event);
  renderTasks();
  showBubble(task);
  const nextState = EVENT_TO_STATE[event.type] || 'waving';
  setState(nextState, event.type === 'completed' ? 2600 : 5200);
}

function tick(now) {
  const state = STATES[stateName];
  const interval = 1000 / state.fps;
  if (!lastFrameAt || now - lastFrameAt >= interval) {
    frame = (frame + 1) % state.frames;
    lastFrameAt = now;
    pet.style.backgroundPosition = `-${frame * CELL_WIDTH}px -${state.row * CELL_HEIGHT}px`;
  }

  if (stateUntil && Date.now() > stateUntil) {
    setState('idle');
  }

  requestAnimationFrame(tick);
}

if (window.desktopPet) {
  window.desktopPet.onEvent(handlePetEvent);
}

taskList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-task-id]');
  if (!button) return;
  activeTaskId = button.dataset.taskId;
  const task = tasks.get(activeTaskId);
  if (!task) return;
  renderTasks();
  showBubble(task, { force: true });
  setState(EVENT_TO_STATE[task.status] || 'waving', 4200);
});

bubbleDismiss.addEventListener('click', () => {
  bubbleDismissedTaskId = activeTaskId;
  bubble.hidden = true;
});

sizeDown.addEventListener('click', () => setPetScale(petScale - 0.06));
sizeUp.addEventListener('click', () => setPetScale(petScale + 0.06));

setPetScale(petScale);
setState('idle');
requestAnimationFrame(tick);
