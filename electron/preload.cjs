const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('oraculumDesktop', {
  isDesktop: true,
  platform: process.platform,

  setIgnoreMouseEvents: (ignore, forward = true) => {
    ipcRenderer.send('companion:set-ignore-mouse', Boolean(ignore), Boolean(forward));
  },

  moveWindowBy: (dx, dy, persist = true) => {
    ipcRenderer.send('companion:move-by', Number(dx) || 0, Number(dy) || 0, Boolean(persist));
  },

  setWindowPosition: (x, y, persist = true) =>
    ipcRenderer.invoke('companion:set-position', Number(x) || 0, Number(y) || 0, Boolean(persist)),

  getWindowBounds: () => ipcRenderer.invoke('companion:get-bounds'),

  getWorkArea: () => ipcRenderer.invoke('companion:get-work-area'),

  resetPosition: (corner) => ipcRenderer.invoke('companion:reset-position', corner || 'bottom-right'),

  getDisplays: () => ipcRenderer.invoke('companion:get-displays'),

  moveToMonitor: (displayId) => ipcRenderer.invoke('companion:move-to-monitor', Number(displayId)),

  setWindowSizeScale: (scale) => {
    ipcRenderer.send('companion:set-size-scale', Number(scale) || 1);
  },

  setAlwaysOnTop: (enabled) => {
    ipcRenderer.send('companion:set-always-on-top', Boolean(enabled));
  },

  setVisible: (visible) => {
    ipcRenderer.send('companion:set-visible', Boolean(visible));
  },

  setLoginItem: (openAtLogin) => {
    ipcRenderer.send('companion:set-login-item', Boolean(openAtLogin));
  },

  openMainWindow: (route = '/observatory') => {
    ipcRenderer.send('app:open-main', String(route || '/observatory'));
  },

  quitApp: () => {
    ipcRenderer.send('app:quit');
  },

  getDesktopState: () => ipcRenderer.invoke('companion:get-state'),

  saveDesktopPrefs: (patch) => {
    ipcRenderer.send('companion:save-prefs', patch || {});
  },

  onCursorUpdate: (callback) => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('companion:cursor', handler);
    return () => {
      ipcRenderer.removeListener('companion:cursor', handler);
    };
  },

  onTrayCommand: (callback) => {
    const handler = (_event, command) => callback(command);
    ipcRenderer.on('companion:tray-command', handler);
    return () => {
      ipcRenderer.removeListener('companion:tray-command', handler);
    };
  },
});
