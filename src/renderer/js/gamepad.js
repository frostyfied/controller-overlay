/**
 * Gamepad Engine & Auto-Detection
 * Supports Standard Gamepad Mapping (W3C standard), custom vendor signatures,
 * deadzone filtering, and simulated inputs for testing.
 */

class GamepadEngine {
  constructor(options = {}) {
    this.deadzone = Number.isFinite(options.deadzone)
      ? Math.max(0, Math.min(0.99, options.deadzone))
      : 0.08;
    this.onStateChange = options.onStateChange || null;
    this.onConnectionChange = options.onConnectionChange || null;

    this.activeGamepadIndex = null;
    this.detectedType = 'none'; // 'xbox' | 'playstation' | 'generic' | 'none'
    this.manualOverride = 'auto'; // 'auto' | 'xbox' | 'playstation'
    this.isRunning = false;
    this.isSimulating = false;
    this.simulatedState = null;

    this.currentState = this._createEmptyState();

    this._bindEvents();
  }

  _createEmptyState() {
    return {
      connected: false,
      id: '',
      type: 'none',
      buttons: {
        a: false, // Xbox A / PS Cross
        b: false, // Xbox B / PS Circle
        x: false, // Xbox X / PS Square
        y: false, // Xbox Y / PS Triangle
        lb: false, // Left Bumper / L1
        rb: false, // Right Bumper / R1
        lt: 0.0, // Left Trigger / L2 (0.0 to 1.0)
        rt: 0.0, // Right Trigger / R2 (0.0 to 1.0)
        back: false, // View / Share / Select
        start: false, // Menu / Options / Start
        l3: false, // Left Stick Click
        r3: false, // Right Stick Click
        dpadUp: false,
        dpadDown: false,
        dpadLeft: false,
        dpadRight: false,
        guide: false, // Xbox Guide / PS Home
        touchpad: false // PS Touchpad Click
      },
      axes: {
        leftStick: { x: 0.0, y: 0.0 },
        rightStick: { x: 0.0, y: 0.0 }
      }
    };
  }

  _bindEvents() {
    if (typeof window === 'undefined') return;
    window.addEventListener('gamepadconnected', (e) => {
      console.log(`[Gamepad] Connected at index ${e.gamepad.index}: ${e.gamepad.id}`);
      if (this.activeGamepadIndex === null) {
        this.activeGamepadIndex = e.gamepad.index;
      }
      this._updateDetection(e.gamepad);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      console.log(`[Gamepad] Disconnected from index ${e.gamepad.index}`);
      if (this.activeGamepadIndex === e.gamepad.index) {
        this._findNextActiveGamepad();
      }
    });
  }

  _findNextActiveGamepad() {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    let found = null;
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i] && gamepads[i].connected) {
        found = gamepads[i];
        this.activeGamepadIndex = i;
        break;
      }
    }

    if (!found) {
      this.activeGamepadIndex = null;
      this.detectedType = 'none';
      this.currentState = this._createEmptyState();
      if (this.onConnectionChange) {
        this.onConnectionChange(false, null, this.getEffectiveLayout());
      }
    } else {
      this._updateDetection(found);
    }
  }

  _detectGamepadType(gamepadId) {
    if (!gamepadId) return 'xbox';
    const id = gamepadId.toLowerCase();

    // PlayStation indicators:
    // Vendor ID 054c (Sony), or strings containing dualshock, dualsense, playstation, ps4, ps5, wireless controller
    const psPatterns = ['054c', 'dualshock', 'dualsense', 'playstation', 'ps4', 'ps5', 'sony'];
    for (const pattern of psPatterns) {
      if (id.includes(pattern)) {
        return 'playstation';
      }
    }

    // Generic "Wireless Controller" on macOS/Windows without XInput is often DualShock/DualSense
    if (id.includes('wireless controller') && !id.includes('xbox')) {
      return 'playstation';
    }

    // Xbox indicators:
    // Vendor ID 045e (Microsoft), xinput, xbox, 360, one, series
    const xboxPatterns = ['045e', 'xinput', 'xbox', '360', 'series'];
    for (const pattern of xboxPatterns) {
      if (id.includes(pattern)) {
        return 'xbox';
      }
    }

    // Standard fallback for PC gaming is Xbox layout
    return 'xbox';
  }

  _updateDetection(gamepad) {
    this.detectedType = this._detectGamepadType(gamepad.id);
    if (this.onConnectionChange) {
      this.onConnectionChange(true, gamepad, this.getEffectiveLayout());
    }
  }

  getEffectiveLayout() {
    if (this.manualOverride === 'xbox') return 'xbox';
    if (this.manualOverride === 'playstation') return 'playstation';
    return this.detectedType === 'playstation' ? 'playstation' : 'xbox';
  }

  setLayoutOverride(override) {
    // override: 'auto' | 'xbox' | 'playstation'
    this.manualOverride = override;
    if (this.onConnectionChange) {
      const activeGamepad = this.getActiveGamepad();
      this.onConnectionChange(!!activeGamepad || this.isSimulating, activeGamepad, this.getEffectiveLayout());
    }
  }

  getActiveGamepad() {
    const gamepads = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    if (this.activeGamepadIndex !== null && gamepads[this.activeGamepadIndex] && gamepads[this.activeGamepadIndex].connected) {
      return gamepads[this.activeGamepadIndex];
    }
    // Dynamic fallback: If index shifted due to Steam/game launch, find first active
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i] && gamepads[i].connected) {
        this.activeGamepadIndex = i;
        this._updateDetection(gamepads[i]);
        return gamepads[i];
      }
    }
    return null;
  }

  _applyDeadzone(val) {
    if (Math.abs(val) < this.deadzone) return 0.0;
    // Rescale smoothly from deadzone to 1.0
    const sign = Math.sign(val);
    const scaled = (Math.abs(val) - this.deadzone) / (1.0 - this.deadzone);
    return Math.min(1.0, Math.max(-1.0, sign * scaled));
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastPollTime = 0;

    // Check if a gamepad is already connected at start
    this._findNextActiveGamepad();

    // 1. High-frequency background interval (Never throttles when gaming/unfocused)
    this.pollInterval = setInterval(() => {
      if (!this.isRunning) return;
      this._poll();
    }, 16);

    // 2. Vsync loop for ultra-smooth rendering when window has focus/visibility
    const pollRaf = () => {
      if (!this.isRunning) return;
      this._poll();
      if (typeof requestAnimationFrame !== 'undefined') {
        this.rafId = requestAnimationFrame(pollRaf);
      }
    };
    if (typeof requestAnimationFrame !== 'undefined') {
      this.rafId = requestAnimationFrame(pollRaf);
    }

    // 3. Auto-recover connections on window focus or visibility change
    if (typeof window !== 'undefined') {
      this._onVisibilityChange = () => {
        this._findNextActiveGamepad();
      };
      window.addEventListener('focus', this._onVisibilityChange);
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  stop() {
    this.isRunning = false;
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    if (this.rafId && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (typeof window !== 'undefined' && this._onVisibilityChange) {
      window.removeEventListener('focus', this._onVisibilityChange);
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
  }

  _poll() {
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    // Throttle to max ~125Hz to prevent duplicate work between setInterval and rAF
    if (now - this.lastPollTime < 7) return;
    this.lastPollTime = now;

    if (this.isSimulating && this.simulatedState) {
      this.currentState = this.simulatedState;
      if (this.onStateChange) {
        this.onStateChange(this.currentState, this.getEffectiveLayout());
      }
      return;
    }

    const gp = this.getActiveGamepad();
    if (!gp) {
      if (this.currentState.connected) {
        this.currentState = this._createEmptyState();
        if (this.onStateChange) {
          this.onStateChange(this.currentState, this.getEffectiveLayout());
        }
      }
      return;
    }

    // Read buttons according to W3C Standard Gamepad Mapping
    const b = gp.buttons;
    const getBtn = (idx) => (b[idx] ? b[idx].pressed : false);
    const getTriggerVal = (idx) => {
      if (!b[idx]) return 0.0;
      if (typeof b[idx].value === 'number') return b[idx].value;
      return b[idx].pressed ? 1.0 : 0.0;
    };

    const axes = gp.axes || [];
    const lx = this._applyDeadzone(axes[0] || 0.0);
    const ly = this._applyDeadzone(axes[1] || 0.0);
    const rx = this._applyDeadzone(axes[2] || 0.0);
    const ry = this._applyDeadzone(axes[3] || 0.0);

    this.currentState = {
      connected: true,
      id: gp.id,
      type: this.detectedType,
      buttons: {
        a: getBtn(0),
        b: getBtn(1),
        x: getBtn(2),
        y: getBtn(3),
        lb: getBtn(4),
        rb: getBtn(5),
        lt: getTriggerVal(6),
        rt: getTriggerVal(7),
        back: getBtn(8),
        start: getBtn(9),
        l3: getBtn(10),
        r3: getBtn(11),
        dpadUp: getBtn(12),
        dpadDown: getBtn(13),
        dpadLeft: getBtn(14),
        dpadRight: getBtn(15),
        guide: getBtn(16),
        touchpad: getBtn(17)
      },
      axes: {
        leftStick: { x: lx, y: ly },
        rightStick: { x: rx, y: ry }
      }
    };

    if (this.onStateChange) {
      this.onStateChange(this.currentState, this.getEffectiveLayout());
    }
  }

  // --- Simulator / Demo Mode ---
  startSimulation() {
    this.isSimulating = true;
    this.simulatedState = this._createEmptyState();
    this.simulatedState.connected = true;
    this.simulatedState.id = 'Virtual Simulator Controller';
    this.simulatedState.type = this.getEffectiveLayout();
    if (this.onConnectionChange) {
      this.onConnectionChange(true, { id: this.simulatedState.id }, this.getEffectiveLayout());
    }
  }

  stopSimulation() {
    this.isSimulating = false;
    this.simulatedState = null;
    this._findNextActiveGamepad();
  }

  setSimulatedInput(patch) {
    if (!this.isSimulating || !this.simulatedState) {
      this.startSimulation();
    }
    if (patch.buttons) {
      Object.assign(this.simulatedState.buttons, patch.buttons);
    }
    if (patch.axes) {
      if (patch.axes.leftStick) Object.assign(this.simulatedState.axes.leftStick, patch.axes.leftStick);
      if (patch.axes.rightStick) Object.assign(this.simulatedState.axes.rightStick, patch.axes.rightStick);
    }
  }
}

// Export for browser script or Node test
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GamepadEngine;
}
