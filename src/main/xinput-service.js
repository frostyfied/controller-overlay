const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

class XInputService {
  constructor(options = {}) {
    this.deadzone = Number.isFinite(options.deadzone)
      ? Math.max(0, Math.min(0.99, options.deadzone))
      : 0.08;
    this.onInput = options.onInput || null;
    this.onConnectionChange = options.onConnectionChange || null;
    this.child = null;
    this.isConnected = false;
    this.buffer = '';
    this.stopping = false;
    this.restartTimer = null;
    this.restartDelay = options.restartDelay || 1500;
  }

  _applyDeadzone(val) {
    if (Math.abs(val) < this.deadzone) return 0.0;
    const sign = Math.sign(val);
    const scaled = (Math.abs(val) - this.deadzone) / (1.0 - this.deadzone);
    return Math.min(1.0, Math.max(-1.0, sign * scaled));
  }

  start() {
    if (this.child) return;
    this.stopping = false;

    // electron-builder stores executables outside app.asar. Keep the source
    // tree path for development and use the unpacked path in packaged builds.
    const unpackedExe = process.resourcesPath
      ? path.join(process.resourcesPath, 'app.asar.unpacked', 'src', 'main', 'xinput-bridge.exe')
      : null;
    const sourceExe = path.join(__dirname, 'xinput-bridge.exe');
    // Prefer the real unpacked executable in packaged builds. Electron's ASAR
    // fs shim can report the virtual archive path as existing even though
    // Windows cannot spawn an executable from inside app.asar.
    const exePaths = [unpackedExe, sourceExe].filter(Boolean);
    const exePath = exePaths.find((candidate) => fs.existsSync(candidate));
    if (!exePath) {
      console.warn('[XInputService] xinput-bridge.exe not found. Checked:', exePaths.join(', '));
      return;
    }

    try {
      const child = spawn(exePath, [], {
        stdio: ['pipe', 'pipe', 'ignore'],
        windowsHide: true
      });
      this.child = child;

      child.stdout.on('data', (chunk) => {
        this.buffer += chunk.toString();
        const lines = this.buffer.split('\n');
        this.buffer = lines.pop(); // keep remainder

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const data = JSON.parse(trimmed);
            this._handleRawData(data);
          } catch (e) {
            // Ignore parse errors from partial buffer
          }
        }
      });

      child.on('spawn', () => {
        console.log('[XInputService] Native XInput listener started:', exePath);
      });

      const handleExit = (reason) => {
        if (this.child !== child) return;
        this.child = null;
        if (this.isConnected) {
          this._handleRawData({ c: 0 });
        }
        if (!this.stopping && !this.restartTimer) {
          console.warn('[XInputService] Listener stopped; retrying in', this.restartDelay, 'ms:', reason);
          this.restartTimer = setTimeout(() => {
            this.restartTimer = null;
            this.start();
          }, this.restartDelay);
        }
      };

      child.on('error', (err) => {
        console.warn('[XInputService] Process error:', err.message);
        handleExit(err.message);
      });

      child.on('exit', (code, signal) => {
        handleExit(`exit code ${code}, signal ${signal}`);
      });
    } catch (err) {
      console.error('[XInputService] Failed to start:', err.message);
    }
  }

  _handleRawData(d) {
    const connected = d.c === 1;

    if (connected !== this.isConnected) {
      this.isConnected = connected;
      if (this.onConnectionChange) {
        this.onConnectionChange(connected, connected ? `Xbox Controller (Slot ${d.s || 0})` : 'None');
      }
    }

    if (!connected || !this.onInput) return;

    const b = d.b || 0;
    const frame = {
      connected: true,
      id: `Xbox Controller (Slot ${d.s || 0})`,
      type: 'xbox',
      buttons: {
        a: (b & 0x1000) !== 0,
        b: (b & 0x2000) !== 0,
        x: (b & 0x4000) !== 0,
        y: (b & 0x8000) !== 0,
        lb: (b & 0x0100) !== 0,
        rb: (b & 0x0200) !== 0,
        lt: Math.min(1.0, (d.lt || 0) / 255.0),
        rt: Math.min(1.0, (d.rt || 0) / 255.0),
        back: (b & 0x0020) !== 0,
        start: (b & 0x0010) !== 0,
        l3: (b & 0x0040) !== 0,
        r3: (b & 0x0080) !== 0,
        dpadUp: (b & 0x0001) !== 0,
        dpadDown: (b & 0x0002) !== 0,
        dpadLeft: (b & 0x0004) !== 0,
        dpadRight: (b & 0x0008) !== 0,
        guide: false,
        touchpad: false
      },
      axes: {
        leftStick: {
          x: this._applyDeadzone((d.lx || 0) / 32767.0),
          y: this._applyDeadzone(-(d.ly || 0) / 32767.0)
        },
        rightStick: {
          x: this._applyDeadzone((d.rx || 0) / 32767.0),
          y: this._applyDeadzone(-(d.ry || 0) / 32767.0)
        }
      }
    };

    this.onInput(frame);
  }

  stop() {
    this.stopping = true;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.child) {
      const child = this.child;
      this.child = null;
      try {
        child.kill();
      } catch (e) {}
    }
  }
}

module.exports = XInputService;
