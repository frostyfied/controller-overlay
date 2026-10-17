const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const SettingsManager = require('./settings');
const XInputService = require('./xinput-service');

// ============================================================================
// CRITICAL CHROMIUM FLAGS FOR IN-GAME BACKGROUND GAMEPAD POLLING
// ============================================================================
// Keep Chromium's Windows Gaming Input backend enabled so controllers remain
// available to the Gamepad API while another application (such as a game) is
// foregrounded. Prevent Chromium from throttling the overlay renderer too.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-renderer-backgrounding');

let mainWindow = null;          // Transparent HUD Overlay
let controlCenterWindow = null; // Native Desktop Control Center Window
let isLocked = false;
let isQuitting = false;
let settingsManager = null;
let xinputService = null;
let saveBoundsTimeout = null;
let tray = null;

let appState = {
  isLocked: false,
  opacity: 0.95,
  scale: 1.0,
  skin: 'white',
  layout: 'auto',
  effectiveLayout: 'xbox',
  hideBorder: true,
  connected: false,
  controllerId: 'None',
  isSimulating: false
};

function createOverlayWindow() {
  if (!settingsManager) {
    settingsManager = new SettingsManager();
  }
  const savedSettings = settingsManager.get();

  // Initialize app state from persisted settings
  appState.opacity = savedSettings.opacity ?? 0.95;
  appState.scale = savedSettings.scale ?? 1.0;
  appState.skin = savedSettings.skin ?? 'white';
  appState.layout = savedSettings.layout ?? 'auto';
  appState.hideBorder = savedSettings.hideBorder ?? true;

  const windowOptions = {
    width: savedSettings.bounds.width || 620,
    height: savedSettings.bounds.height || 480,
    minWidth: 400,
    minHeight: 320,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false // Full 60/120fps polling even when games have focus!
    }
  };

  if (typeof savedSettings.bounds.x === 'number' && typeof savedSettings.bounds.y === 'number') {
    windowOptions.x = savedSettings.bounds.x;
    windowOptions.y = savedSettings.bounds.y;
  }

  mainWindow = new BrowserWindow(windowOptions);
  mainWindow.webContents.setBackgroundThrottling(false);

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Debounced listener to auto-persist window movements and resizes
  const debouncedSaveBounds = () => {
    if (saveBoundsTimeout) clearTimeout(saveBoundsTimeout);
    saveBoundsTimeout = setTimeout(() => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const bounds = mainWindow.getBounds();
      settingsManager.save({ bounds });
    }, 300);
  };

  mainWindow.on('move', debouncedSaveBounds);
  mainWindow.on('resize', debouncedSaveBounds);

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (!isQuitting) {
      // If overlay is explicitly closed, quit the application
      isQuitting = true;
      app.quit();
    }
  });
}

function createControlCenterWindow() {
  if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
    controlCenterWindow.show();
    controlCenterWindow.focus();
    return;
  }

  controlCenterWindow = new BrowserWindow({
    width: 980,
    height: 750,
    minWidth: 720,
    minHeight: 560,
    frame: true,
    title: 'Controller Overlay - Control Center',
    backgroundColor: '#080c14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  controlCenterWindow.webContents.setBackgroundThrottling(false);

  controlCenterWindow.loadFile(path.join(__dirname, '../control-center/index.html'));

  // When user clicks 'X' on Control Center, hide it to the system tray
  controlCenterWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      controlCenterWindow.hide();
    }
  });

  controlCenterWindow.on('closed', () => {
    controlCenterWindow = null;
  });
}

function broadcastState() {
  if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
    controlCenterWindow.webContents.send('control-center:state-update', appState);
  }
}

function handleCommand(command, value) {
  switch (command) {
    case 'set-lock':
      isLocked = !!value;
      appState.isLocked = isLocked;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.setIgnoreMouseEvents(isLocked, { forward: true });
        mainWindow.webContents.send('overlay:lock-toggled', isLocked);
      }
      broadcastState();
      break;

    case 'set-opacity': {
      const opacity = Math.max(0.15, Math.min(1.0, value));
      settingsManager.save({ opacity });
      appState.opacity = opacity;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:remote-command', { command: 'set-opacity', value: opacity });
      }
      broadcastState();
      break;
    }

    case 'set-scale': {
      const scale = Math.max(0.5, Math.min(2.0, value));
      settingsManager.save({ scale });
      appState.scale = scale;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:remote-command', { command: 'set-scale', value: scale });
      }
      broadcastState();
      break;
    }

    case 'set-skin':
      settingsManager.save({ skin: value });
      appState.skin = value;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:remote-command', { command: 'set-skin', value });
      }
      broadcastState();
      break;

    case 'set-layout':
      settingsManager.save({ layout: value });
      appState.layout = value;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:remote-command', { command: 'set-layout', value });
      }
      broadcastState();
      break;

    case 'set-border':
      settingsManager.save({ hideBorder: value });
      appState.hideBorder = value;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:remote-command', { command: 'set-border', value });
      }
      broadcastState();
      break;

    case 'toggle-simulator':
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:remote-command', { command: 'toggle-simulator' });
      }
      break;
  }
}

function createTray() {
  const icon = nativeImage.createFromBuffer(
    Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAZElEQVQ4T2NkoBAwUqifYdQAgv8M/9EwYwADw4ePHz/CMCY8hgwMDAwMDIwwA0CYgYGB4T8DAwMDEwMjIyNuZRBmYGBg+M9AjNnoBoAwAxjA/Pnzf/z7948RJsBAP1eMGlA3DQAAhSke86m/0+YAAAAASUVORK5CYII=', 'base64')
  );

  tray = new Tray(icon);
  tray.setToolTip('Controller Overlay');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Control Center',
      click: () => {
        if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
          controlCenterWindow.show();
          controlCenterWindow.focus();
        } else {
          createControlCenterWindow();
        }
      }
    },
    {
      label: 'Toggle Click-Through Lock',
      click: () => {
        handleCommand('set-lock', !isLocked);
      }
    },
    { type: 'separator' },
    {
      label: 'Exit',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
      if (controlCenterWindow.isVisible()) {
        controlCenterWindow.focus();
      } else {
        controlCenterWindow.show();
        controlCenterWindow.focus();
      }
    } else {
      createControlCenterWindow();
    }
  });
}

// IPC Handlers for Overlay HUD
ipcMain.on('window:close', () => {
  isQuitting = true;
  app.quit();
});

ipcMain.on('window:minimize', () => {
  // The HUD must remain alive and visible over the game while the desktop
  // control window is minimized. Minimizing mainWindow also removes the HUD.
  if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
    controlCenterWindow.minimize();
  }
});

ipcMain.on('dashboard:open', () => {
  if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
    controlCenterWindow.show();
    controlCenterWindow.focus();
  } else {
    createControlCenterWindow();
  }
});

ipcMain.on('window:set-ignore-mouse', (_event, { ignore, forward }) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    isLocked = ignore;
    appState.isLocked = isLocked;
    mainWindow.setIgnoreMouseEvents(ignore, { forward: !!forward });
    broadcastState();
  }
});

ipcMain.on('overlay:toggle-lock', () => {
  handleCommand('set-lock', !isLocked);
});

ipcMain.on('overlay:set-lock-state', (_event, locked) => {
  handleCommand('set-lock', !!locked);
});

ipcMain.on('overlay:input-frame', (_event, frame) => {
  if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
    controlCenterWindow.webContents.send('control-center:input-frame', frame);
  }
});

ipcMain.on('overlay:gamepad-status', (_event, status) => {
  // Keep status from the native background reader authoritative while it has
  // a controller. Chromium's foreground Gamepad API can report a stale or
  // temporarily disconnected view when a game takes focus.
  if (appState.inputSource === 'native-xinput' && status.source === 'browser') return;
  if (appState.inputSource === 'simulator' && status.source === 'native-xinput' && status.isSimulating) return;
  appState.inputSource = status.connected ? (status.source || 'browser') : null;
  appState.connected = status.connected;
  appState.controllerId = status.id;
  appState.effectiveLayout = status.layout;
  appState.isSimulating = status.isSimulating;
  broadcastState();
});

ipcMain.on('overlay:set-opacity', (_event, val) => {
  handleCommand('set-opacity', val);
});

ipcMain.handle('overlay:get-opacity', () => {
  return settingsManager ? settingsManager.get().opacity : 0.95;
});

ipcMain.handle('settings:get', () => {
  return settingsManager ? settingsManager.get() : {};
});

ipcMain.on('settings:save', (_event, patch) => {
  if (settingsManager) {
    settingsManager.save(patch);
    appState = { ...appState, ...patch };
    broadcastState();
  }
});

// IPC Handlers for Control Center
ipcMain.handle('control-center:get-state', () => {
  return appState;
});

ipcMain.on('control-center:command', (_event, { command, value }) => {
  handleCommand(command, value);
});

ipcMain.on('control-center:hide', () => {
  if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
    controlCenterWindow.hide();
  }
});

app.whenReady().then(() => {
  createOverlayWindow();
  createControlCenterWindow();
  createTray();

  // Initialize and start background native OS XInput listener (focus-immune)
  xinputService = new XInputService({
    deadzone: 0.08,
    onInput: (frame) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:input-frame', frame);
      }
      if (controlCenterWindow && !controlCenterWindow.isDestroyed()) {
        controlCenterWindow.webContents.send('control-center:input-frame', frame);
      }
    },
    onConnectionChange: (connected, id) => {
      if (!appState.isSimulating) {
        appState.inputSource = connected ? 'native-xinput' : null;
        appState.connected = connected;
        appState.controllerId = id;
        broadcastState();
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('overlay:gamepad-status', {
          connected,
          id,
          source: 'native-xinput',
          layout: appState.effectiveLayout || 'xbox',
          isSimulating: appState.isSimulating
        });
      }
    }
  });

  xinputService.start();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createOverlayWindow();
      createControlCenterWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
  if (xinputService) {
    xinputService.stop();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
