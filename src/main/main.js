const { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const SettingsManager = require('./settings');
const DashboardServer = require('./server');

// ============================================================================
// CRITICAL CHROMIUM FLAGS FOR IN-GAME BACKGROUND GAMEPAD POLLING
// ============================================================================
// 1. Disable Windows Gaming Input (WGI) Data Fetcher (Forces raw XInput so gamepads work when unfocused/in-game)
app.commandLine.appendSwitch('disable-features', 'EnableWindowsGamingInputDataFetcher');
// 2. Prevent Chromium from throttling timers, inputs, and animations when games have focus
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-renderer-backgrounding');

const isWebOnly = process.argv.includes('--web') || process.argv.includes('--no-window');

let mainWindow = null;
let isLocked = false;
let settingsManager = null;
let dashboardServer = null;
let saveBoundsTimeout = null;
let tray = null;

function openInDefaultBrowser(url) {
  const { exec } = require('child_process');
  if (process.platform === 'win32') {
    // Windows start command reliably launches the default registered browser handler
    exec(`start "" "${url}"`, (err) => {
      if (err) {
        shell.openExternal(url).catch((e) => console.error('[Main] Failed to open browser:', e));
      }
    });
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`, (err) => {
      if (err) {
        shell.openExternal(url).catch((e) => console.error('[Main] Failed to open browser:', e));
      }
    });
  } else {
    exec(`xdg-open "${url}"`, (err) => {
      if (err) {
        shell.openExternal(url).catch((e) => console.error('[Main] Failed to open browser:', e));
      }
    });
  }
}

function createWindow() {
  settingsManager = new SettingsManager();
  const savedSettings = settingsManager.get();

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
  });
}

function initDashboardServer() {
  if (!settingsManager) {
    settingsManager = new SettingsManager();
  }
  dashboardServer = new DashboardServer({ port: 4848 });

  // Sync initial persisted settings to server state
  if (settingsManager) {
    const s = settingsManager.get();
    dashboardServer.updateState({
      opacity: s.opacity,
      scale: s.scale,
      skin: s.skin,
      layout: s.layout,
      hideBorder: s.hideBorder,
      isLocked: isLocked
    });
  }

  dashboardServer.onCommand((command, value) => {
    handleDashboardCommand(command, value);
  });

  dashboardServer.start().then((url) => {
    console.log(`[Main] Dashboard online at ${url}. Opening default browser...`);
    setTimeout(() => {
      openInDefaultBrowser(url);
    }, 400);
  }).catch((err) => {
    console.error('[Main] Failed to start dashboard server:', err.message);
  });
}

function handleDashboardCommand(command, value) {
  if (!mainWindow || mainWindow.isDestroyed()) return;

  switch (command) {
    case 'set-lock':
      isLocked = !!value;
      mainWindow.setIgnoreMouseEvents(isLocked, { forward: true });
      mainWindow.webContents.send('overlay:lock-toggled', isLocked);
      dashboardServer.updateState({ isLocked });
      break;

    case 'set-opacity': {
      const opacity = Math.max(0.15, Math.min(1.0, value));
      settingsManager.save({ opacity });
      mainWindow.webContents.send('overlay:remote-command', { command: 'set-opacity', value: opacity });
      dashboardServer.updateState({ opacity });
      break;
    }

    case 'set-scale': {
      const scale = Math.max(0.5, Math.min(2.0, value));
      settingsManager.save({ scale });
      mainWindow.webContents.send('overlay:remote-command', { command: 'set-scale', value: scale });
      dashboardServer.updateState({ scale });
      break;
    }

    case 'set-skin':
      settingsManager.save({ skin: value });
      mainWindow.webContents.send('overlay:remote-command', { command: 'set-skin', value });
      dashboardServer.updateState({ skin: value });
      break;

    case 'set-layout':
      settingsManager.save({ layout: value });
      mainWindow.webContents.send('overlay:remote-command', { command: 'set-layout', value });
      dashboardServer.updateState({ layout: value });
      break;

    case 'set-border':
      settingsManager.save({ hideBorder: value });
      mainWindow.webContents.send('overlay:remote-command', { command: 'set-border', value });
      dashboardServer.updateState({ hideBorder: value });
      break;

    case 'toggle-simulator':
      mainWindow.webContents.send('overlay:remote-command', { command: 'toggle-simulator' });
      break;
  }
}

function createTray() {
  // Create simple 16x16 icon in memory for tray
  const icon = nativeImage.createFromBuffer(
    Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAZElEQVQ4T2NkoBAwUqifYdQAgv8M/9EwYwADw4ePHz/CMCY8hgwMDAwMDIwwA0CYgYGB4T8DAwMDEwMjIyNuZRBmYGBg+M9AjNnoBoAwAxjA/Pnzf/z7948RJsBAP1eMGlA3DQAAhSke86m/0+YAAAAASUVORK5CYII=', 'base64')
  );

  tray = new Tray(icon);
  tray.setToolTip('Controller Overlay');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Web Control Center',
      click: () => openInDefaultBrowser('http://localhost:4848')
    },
    {
      label: 'Toggle Click-Through Lock',
      click: () => {
        isLocked = !isLocked;
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.setIgnoreMouseEvents(isLocked, { forward: true });
          mainWindow.webContents.send('overlay:lock-toggled', isLocked);
          if (dashboardServer) dashboardServer.updateState({ isLocked });
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Exit',
      click: () => app.quit()
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => openInDefaultBrowser('http://localhost:4848'));
}

// IPC Handlers
ipcMain.on('window:close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.on('window:minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('dashboard:open', () => {
  openInDefaultBrowser('http://localhost:4848');
});

ipcMain.on('window:set-ignore-mouse', (_event, { ignore, forward }) => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    isLocked = ignore;
    mainWindow.setIgnoreMouseEvents(ignore, { forward: !!forward });
    if (dashboardServer) dashboardServer.updateState({ isLocked });
  }
});

ipcMain.on('overlay:toggle-lock', () => {
  isLocked = !isLocked;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setIgnoreMouseEvents(isLocked, { forward: true });
    mainWindow.webContents.send('overlay:lock-toggled', isLocked);
    if (dashboardServer) dashboardServer.updateState({ isLocked });
  }
});

ipcMain.on('overlay:set-lock-state', (_event, locked) => {
  isLocked = !!locked;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setIgnoreMouseEvents(isLocked, { forward: true });
    mainWindow.webContents.send('overlay:lock-toggled', isLocked);
    if (dashboardServer) dashboardServer.updateState({ isLocked });
  }
});

ipcMain.on('overlay:input-frame', (_event, frame) => {
  if (dashboardServer) {
    dashboardServer.broadcastInputFrame(frame);
  }
});

ipcMain.on('overlay:gamepad-status', (_event, status) => {
  if (dashboardServer) {
    dashboardServer.updateState({
      connected: status.connected,
      controllerId: status.id,
      effectiveLayout: status.layout,
      isSimulating: status.isSimulating
    });
  }
});

ipcMain.on('overlay:set-opacity', (_event, val) => {
  const opacity = Math.max(0.15, Math.min(1.0, val));
  if (settingsManager) settingsManager.save({ opacity });
  if (dashboardServer) dashboardServer.updateState({ opacity });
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
    if (dashboardServer) dashboardServer.updateState(patch);
  }
});

app.whenReady().then(() => {
  if (!isWebOnly) {
    createWindow();
    createTray();
  }
  initDashboardServer();

  app.on('activate', () => {
    if (!isWebOnly && BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('will-quit', () => {
  if (dashboardServer) {
    dashboardServer.stop();
  }
});

app.on('window-all-closed', () => {
  if (!isWebOnly && process.platform !== 'darwin') {
    app.quit();
  }
});
