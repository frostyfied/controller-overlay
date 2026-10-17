#!/usr/bin/env node

/**
 * Controller Overlay - Standalone Web Server
 * Runs completely independent of Electron.
 * Perfect for OBS Studio Browser Sources, lightweight browser usage,
 * and zero-desktop-footprint setups.
 */

const path = require('path');
const { exec } = require('child_process');
const DashboardServer = require('../main/server');
const SettingsManager = require('../main/settings');

const PORT = parseInt(process.env.PORT, 10) || 4848;
const settingsManager = new SettingsManager();
const initialSettings = settingsManager.get();

const server = new DashboardServer({ port: PORT });

// Update server state from persisted settings
server.updateState({
  opacity: initialSettings.opacity,
  scale: initialSettings.scale,
  skin: initialSettings.skin,
  layout: initialSettings.layout,
  hideBorder: initialSettings.hideBorder,
  isLocked: false
});

// Command handler from WebSocket clients
server.onCommand((command, value) => {
  switch (command) {
    case 'set-opacity': {
      const opacity = Math.max(0.15, Math.min(1.0, value));
      settingsManager.save({ opacity });
      server.updateState({ opacity });
      break;
    }
    case 'set-scale': {
      const scale = Math.max(0.5, Math.min(2.0, value));
      settingsManager.save({ scale });
      server.updateState({ scale });
      break;
    }
    case 'set-skin': {
      settingsManager.save({ skin: value });
      server.updateState({ skin: value });
      break;
    }
    case 'set-layout': {
      settingsManager.save({ layout: value });
      server.updateState({ layout: value });
      break;
    }
    case 'set-border': {
      settingsManager.save({ hideBorder: value });
      server.updateState({ hideBorder: value });
      break;
    }
    case 'toggle-simulator': {
      server.updateState({ isSimulating: !server.state.isSimulating });
      break;
    }
  }
});

function openBrowser(url) {
  if (process.argv.includes('--no-open')) return;
  if (process.platform === 'win32') {
    exec(`start "" "${url}"`);
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
}

server.start().then((url) => {
  console.log('\n======================================================');
  console.log('🎮 CONTROLLER OVERLAY - STANDALONE WEB SERVER');
  console.log('======================================================');
  console.log(`🌐 Web Control Center:   ${url}`);
  console.log(`📺 OBS Browser Source:   ${url}/overlay`);
  console.log('✨ Mode:                  Pure Web (NO Electron desktop app)');
  console.log('======================================================\n');
  console.log('Opening Web Control Center in your default browser...\n');
  console.log('Press Ctrl+C to stop the server.\n');

  setTimeout(() => {
    openBrowser(url);
  }, 400);
}).catch((err) => {
  console.error('[Standalone Server] Failed to start:', err.message);
  process.exit(1);
});

// Clean termination
const shutdown = () => {
  console.log('\nStopping standalone server...');
  server.stop().then(() => {
    console.log('Server stopped. Goodbye!');
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
