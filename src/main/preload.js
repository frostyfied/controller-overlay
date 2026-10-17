const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlayAPI', {
  // Window controls
  close: () => ipcRenderer.send('window:close'),
  minimize: () => ipcRenderer.send('window:minimize'),
  setIgnoreMouseEvents: (ignore, forward = true) => {
    ipcRenderer.send('window:set-ignore-mouse', { ignore, forward });
  },

  // Open Web Dashboard in browser
  openDashboard: () => ipcRenderer.send('dashboard:open'),

  // Opacity controls
  setOpacity: (val) => ipcRenderer.send('overlay:set-opacity', val),
  getOpacity: () => ipcRenderer.invoke('overlay:get-opacity'),

  // Settings persistence
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.send('settings:save', patch),
  
  // Lock state
  toggleLock: () => ipcRenderer.send('overlay:toggle-lock'),
  setLockState: (locked) => ipcRenderer.send('overlay:set-lock-state', locked),

  // Streaming state to web dashboard
  sendInputFrame: (frame) => ipcRenderer.send('overlay:input-frame', frame),
  sendGamepadStatus: (status) => ipcRenderer.send('overlay:gamepad-status', status),
  
  // Remote commands listener (from Web Dashboard)
  onRemoteCommand: (callback) => {
    const subscription = (_event, { command, value }) => callback(command, value);
    ipcRenderer.on('overlay:remote-command', subscription);
    return () => ipcRenderer.removeListener('overlay:remote-command', subscription);
  },

  // Event listeners for lock state changes
  onLockToggled: (callback) => {
    const subscription = (_event, locked) => callback(locked);
    ipcRenderer.on('overlay:lock-toggled', subscription);
    return () => ipcRenderer.removeListener('overlay:lock-toggled', subscription);
  },

  // Native background XInput frames from Main Process
  onInputFrame: (callback) => {
    const subscription = (_event, frame) => callback(frame);
    ipcRenderer.on('overlay:input-frame', subscription);
    return () => ipcRenderer.removeListener('overlay:input-frame', subscription);
  },

  // Gamepad status from Main Process
  onGamepadStatus: (callback) => {
    const subscription = (_event, status) => callback(status);
    ipcRenderer.on('overlay:gamepad-status', subscription);
    return () => ipcRenderer.removeListener('overlay:gamepad-status', subscription);
  }
});

contextBridge.exposeInMainWorld('controlCenterAPI', {
  sendCommand: (command, value) => {
    ipcRenderer.send('control-center:command', { command, value });
  },
  getInitialState: () => ipcRenderer.invoke('control-center:get-state'),
  hide: () => ipcRenderer.send('control-center:hide'),
  onStateUpdate: (callback) => {
    const subscription = (_event, state) => callback(state);
    ipcRenderer.on('control-center:state-update', subscription);
    return () => ipcRenderer.removeListener('control-center:state-update', subscription);
  },
  onInputFrame: (callback) => {
    const subscription = (_event, frame) => callback(frame);
    ipcRenderer.on('control-center:input-frame', subscription);
    return () => ipcRenderer.removeListener('control-center:input-frame', subscription);
  }
});
