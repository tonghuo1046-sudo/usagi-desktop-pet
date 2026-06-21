const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopPet', {
  onEvent(callback) {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('pet-event', listener);
    return () => ipcRenderer.off('pet-event', listener);
  },
});
