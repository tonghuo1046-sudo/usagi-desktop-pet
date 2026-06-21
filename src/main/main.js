const path = require('path');
const { app, BrowserWindow, ipcMain, Menu, Tray } = require('electron');
const { PetEventBus } = require('./eventBus');
const { DEFAULT_CONFIG } = require('./config');
const { startEventServer } = require('./eventServer');
const { startMockAdapter } = require('../adapters/mockAdapter');
const { startCodexDesktopAdapter } = require('../adapters/codexDesktopAdapter');

const bus = new PetEventBus();
const disposers = [];
let mainWindow = null;
let tray = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: DEFAULT_CONFIG.window.width,
    height: DEFAULT_CONFIG.window.height,
    transparent: true,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  bus.subscribe((event) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('pet-event', event);
  });
}

function createTray() {
  tray = new Tray(path.join(__dirname, '..', '..', 'assets', 'tray.ico'));
  const menu = Menu.buildFromTemplate([
    {
      label: 'Show Usagi',
      click: () => mainWindow && mainWindow.show(),
    },
    {
      label: 'Hide Usagi',
      click: () => mainWindow && mainWindow.hide(),
    },
    {
      label: 'Quit',
      click: () => app.quit(),
    },
  ]);
  tray.setToolTip('Usagi Desktop Pet');
  tray.setContextMenu(menu);
}

function startAdapters() {
  disposers.push(startEventServer(bus, DEFAULT_CONFIG.eventServer));
  if (DEFAULT_CONFIG.adapters.mock) {
    disposers.push(startMockAdapter(bus));
  }
  if (DEFAULT_CONFIG.adapters.codexDesktop) {
    disposers.push(startCodexDesktopAdapter(bus, DEFAULT_CONFIG.paths));
  }
}

app.whenReady().then(() => {
  createWindow();
  mainWindow.webContents.once('did-finish-load', startAdapters);

  try {
    createTray();
  } catch {
    // A tray icon is optional during early development.
  }
});

app.on('before-quit', () => {
  while (disposers.length) {
    const dispose = disposers.pop();
    dispose();
  }
});

ipcMain.on('pet:drag-start', () => {});

app.on('window-all-closed', (event) => {
  event.preventDefault();
});
