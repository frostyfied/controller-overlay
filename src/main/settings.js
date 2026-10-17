let app = null;
try {
  const electron = require('electron');
  if (electron && electron.app) {
    app = electron.app;
  }
} catch (e) {
  // Pure Node.js mode without Electron
}
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  bounds: {
    width: 620,
    height: 480
  },
  opacity: 0.95,
  scale: 1.0,
  layout: 'auto', // 'auto' | 'xbox' | 'playstation'
  skin: 'modern', // 'modern' / 'white' (GamepadViewer White) | 'dark' (GamepadViewer Dark) | 'cyber' (Neon HUD)
  hideBorder: true // Hide all window borders/boxes for pure controller display
};

class SettingsManager {
  constructor(customPath = null) {
    this.filePath = customPath || (app ? path.join(app.getPath('userData'), 'overlay-settings.json') : path.join(__dirname, '../../overlay-settings.json'));
    this.settings = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          bounds: { ...DEFAULT_SETTINGS.bounds, ...(parsed.bounds || {}) }
        };
      }
    } catch (err) {
      console.warn('[Settings] Failed to read settings file, using defaults:', err.message);
    }
    return { ...DEFAULT_SETTINGS };
  }

  save(patch = {}) {
    try {
      this.settings = {
        ...this.settings,
        ...patch,
        bounds: patch.bounds ? { ...this.settings.bounds, ...patch.bounds } : this.settings.bounds
      };

      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(this.filePath, JSON.stringify(this.settings, null, 2), 'utf8');
      return true;
    } catch (err) {
      console.error('[Settings] Failed to save settings:', err.message);
      return false;
    }
  }

  get() {
    return this.settings;
  }
}

module.exports = SettingsManager;
