// Main Overlay UI Controller with Web Dashboard Integration & 0ms Remote Sync
document.addEventListener('DOMContentLoaded', async () => {
  const overlayRoot = document.getElementById('overlay-root');
  const opacitySlider = document.getElementById('opacity-slider');
  const opacityVal = document.getElementById('opacity-val');
  const btnLock = document.getElementById('btn-lock');
  const btnClose = document.getElementById('btn-close');
  const btnMin = document.getElementById('btn-minimize');
  const btnOpenDashboard = document.getElementById('btn-open-dashboard');
  const layoutBtns = document.querySelectorAll('.pill-btn[data-layout]');
  const scaleBtns = document.querySelectorAll('.pill-scale');
  const skinBtns = document.querySelectorAll('.pill-btn[data-skin]');
  const btnBorderless = document.getElementById('btn-borderless');
  const btnSimulator = document.getElementById('btn-simulator');
  const detectedBadge = document.getElementById('detected-badge');
  const controllerStage = document.getElementById('controller-stage');
  const hudToast = document.getElementById('hud-toast');
  const toastMsg = hudToast ? hudToast.querySelector('.hud-toast-msg') : null;
  const toastIcon = hudToast ? hudToast.querySelector('.hud-toast-icon') : null;

  let currentOpacity = 0.95;
  let currentLayout = 'auto'; // 'auto' | 'xbox' | 'playstation'
  let currentSkin = 'white'; // 'white' | 'dark' | 'cyber'
  let currentScale = 1.0;
  let hideBorder = true; // Clean controller-only mode
  let isLocked = false;
  let simulatorTimer = null;
  let toastTimer = null;
  let lastStreamTime = 0;
  let nativeInputActive = false;

  // In-Game HUD Toast System
  function showToast(message, icon = '⚡') {
    if (!hudToast || !toastMsg) return;
    toastMsg.textContent = message;
    if (toastIcon) toastIcon.textContent = icon;
    hudToast.classList.add('visible');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      hudToast.classList.remove('visible');
    }, 1400);
  }

  // Initialize Controller SVG View with Modern Skin default
  const controllerView = new ControllerView(controllerStage, currentSkin);

  // Initialize Gamepad Engine
  const gamepadEngine = new GamepadEngine({
    deadzone: 0.08,
    onConnectionChange: (connected, gamepad, effectiveLayout) => {
      if (nativeInputActive && !gamepadEngine.isSimulating) return;
      console.log(`[App] Gamepad status changed: connected=${connected}, layout=${effectiveLayout}`);
      controllerView.setLayout(effectiveLayout);

      if (connected) {
        detectedBadge.classList.add('connected');
        const layoutLabel = effectiveLayout.toUpperCase();
        detectedBadge.textContent = `${layoutLabel} READY`;
        detectedBadge.title = gamepad ? gamepad.id : 'Active Controller';
        showToast(`CONTROLLER CONNECTED: ${layoutLabel}`, '🎮');
      } else {
        detectedBadge.classList.remove('connected');
        detectedBadge.textContent = 'DISCONNECTED';
        detectedBadge.title = 'No active gamepad detected';
      }

      // Stream status to Web Dashboard
      if (window.overlayAPI && window.overlayAPI.sendGamepadStatus) {
        window.overlayAPI.sendGamepadStatus({
          connected,
          id: gamepad ? gamepad.id : 'None',
          source: gamepadEngine.isSimulating ? 'simulator' : 'browser',
          layout: effectiveLayout,
          isSimulating: gamepadEngine.isSimulating
        });
      }
    },
    onStateChange: (state, layout) => {
      if (nativeInputActive && !gamepadEngine.isSimulating) return;
      controllerView.setLayout(layout);
      controllerView.update(state);

      // Stream input frames to Web Dashboard (throttled to ~30-60fps)
      const now = performance.now();
      if (now - lastStreamTime > 16) {
        lastStreamTime = now;
        if (window.overlayAPI && window.overlayAPI.sendInputFrame) {
          window.overlayAPI.sendInputFrame(state);
        }
      }
    }
  });

  gamepadEngine.start();

  // Listen for native background XInput frames from Main Process (immune to focus/blur)
  if (window.overlayAPI && window.overlayAPI.onInputFrame) {
    window.overlayAPI.onInputFrame((frame) => {
      if (gamepadEngine.isSimulating) return;
      nativeInputActive = true;
      const effectiveLayout = currentLayout === 'auto' ? (frame.type || 'xbox') : currentLayout;
      controllerView.setLayout(effectiveLayout);
      controllerView.update(frame);

      if (!detectedBadge.classList.contains('connected')) {
        detectedBadge.classList.add('connected');
        detectedBadge.textContent = `${effectiveLayout.toUpperCase()} READY`;
        detectedBadge.title = frame.id || 'Active Gamepad';
      }
    });
  }

  if (window.overlayAPI && window.overlayAPI.onGamepadStatus) {
    window.overlayAPI.onGamepadStatus((status) => {
      if (status.source === 'native-xinput') {
        nativeInputActive = status.connected;
      } else if (nativeInputActive) {
        return;
      }
      if (status.connected) {
        detectedBadge.classList.add('connected');
        const layoutLabel = (status.layout || 'xbox').toUpperCase();
        detectedBadge.textContent = `${layoutLabel} READY`;
        detectedBadge.title = status.id || 'Active Gamepad';
      } else if (!gamepadEngine.getActiveGamepad()) {
        detectedBadge.classList.remove('connected');
        detectedBadge.textContent = 'DISCONNECTED';
      }
    });
  }

  // Opacity handling
  function applyOpacity(val, notify = false, persist = true) {
    currentOpacity = Math.max(0.15, Math.min(1.0, val));
    const percent = Math.round(currentOpacity * 100);
    document.documentElement.style.setProperty('--overlay-opacity', currentOpacity);
    opacitySlider.value = percent;
    opacityVal.textContent = `${percent}%`;

    if (notify) {
      showToast(`OPACITY: ${percent}%`, '👁');
    }

    if (persist && window.overlayAPI && window.overlayAPI.setOpacity) {
      window.overlayAPI.setOpacity(currentOpacity);
    }
  }

  opacitySlider.addEventListener('input', (e) => {
    applyOpacity(e.target.value / 100, false, false);
  });

  opacitySlider.addEventListener('change', (e) => {
    applyOpacity(e.target.value / 100, false, true);
  });

  // Scale handling
  function applyScale(scale, notify = true, persist = true) {
    currentScale = scale;
    controllerStage.style.setProperty('--overlay-scale', scale);
    scaleBtns.forEach(btn => {
      if (parseFloat(btn.dataset.scale) === scale) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (notify) {
      showToast(`SCALE: ${Math.round(scale * 100)}%`, '📐');
    }

    if (persist && window.overlayAPI && window.overlayAPI.saveSettings) {
      window.overlayAPI.saveSettings({ scale });
    }
  }

  scaleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const scale = parseFloat(btn.dataset.scale);
      applyScale(scale, true, true);
    });
  });

  // Skin switching
  function applySkin(skin, notify = true, persist = true) {
    const effectiveSkin = (skin === 'modern' || !skin) ? 'white' : skin;
    currentSkin = effectiveSkin;
    skinBtns.forEach(btn => {
      if (btn.dataset.skin === effectiveSkin) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    controllerView.setSkin(effectiveSkin);

    if (notify) {
      let skinName = 'WHITE (GAMEPADVIEWER)';
      if (effectiveSkin === 'dark') skinName = 'DARK (GAMEPADVIEWER)';
      else if (effectiveSkin === 'cyber') skinName = 'CYBER HUD';
      showToast(`SKIN: ${skinName}`, '🎨');
    }

    if (persist && window.overlayAPI && window.overlayAPI.saveSettings) {
      window.overlayAPI.saveSettings({ skin: effectiveSkin });
    }
  }

  skinBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      applySkin(btn.dataset.skin, true, true);
    });
  });

  // Borderless / Clean Mode
  function applyBorderMode(clean, notify = true, persist = true) {
    hideBorder = clean;
    if (clean) {
      document.body.classList.add('mode-clean');
      document.body.classList.remove('mode-framed');
      if (btnBorderless) {
        btnBorderless.classList.add('active');
        btnBorderless.textContent = 'CLEAN';
      }
      if (notify) showToast('PURE CONTROLLER: BORDERS HIDDEN', '✨');
    } else {
      document.body.classList.remove('mode-clean');
      document.body.classList.add('mode-framed');
      if (btnBorderless) {
        btnBorderless.classList.remove('active');
        btnBorderless.textContent = 'BOXED';
      }
      if (notify) showToast('WINDOW FRAME VISIBLE', '🖼');
    }

    if (persist && window.overlayAPI && window.overlayAPI.saveSettings) {
      window.overlayAPI.saveSettings({ hideBorder });
    }
  }

  if (btnBorderless) {
    btnBorderless.addEventListener('click', () => {
      applyBorderMode(!hideBorder, true, true);
    });
  }

  // Lock & Click-Through handling
  function setLockMode(locked) {
    isLocked = locked;
    if (locked) {
      document.body.classList.remove('mode-setup');
      document.body.classList.add('mode-locked');
      showToast('LOCKED: CLICK-THROUGH ON (Control via Web Dashboard)', '🔒');
    } else {
      document.body.classList.remove('mode-locked');
      document.body.classList.add('mode-setup');
      showToast('UNLOCKED: SETUP MODE ACTIVE', '🔓');
    }
  }

  btnLock.addEventListener('click', () => {
    if (window.overlayAPI && window.overlayAPI.setLockState) {
      window.overlayAPI.setLockState(true);
    } else {
      setLockMode(true);
    }
  });

  // Layout switcher
  function applyLayout(layout, notify = true, persist = true) {
    currentLayout = layout;
    layoutBtns.forEach(btn => {
      if (btn.dataset.layout === layout) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    gamepadEngine.setLayoutOverride(layout);
    const effective = gamepadEngine.getEffectiveLayout();
    controllerView.setLayout(effective);

    if (notify) {
      showToast(`LAYOUT: ${effective.toUpperCase()}`, '🎮');
    }

    if (persist && window.overlayAPI && window.overlayAPI.saveSettings) {
      window.overlayAPI.saveSettings({ layout });
    }
  }

  layoutBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      applyLayout(btn.dataset.layout, true, true);
    });
  });

  // Simulator / Demo mode toggle
  function toggleSimulator() {
    if (gamepadEngine.isSimulating) {
      gamepadEngine.stopSimulation();
      btnSimulator.classList.remove('active');
      btnSimulator.textContent = 'TEST DEMO';
      showToast('SIMULATOR STOPPED', '⏹');
      if (simulatorTimer) {
        cancelAnimationFrame(simulatorTimer);
        simulatorTimer = null;
      }
      if (window.overlayAPI && window.overlayAPI.sendGamepadStatus) {
        window.overlayAPI.sendGamepadStatus({
          connected: nativeInputActive,
          id: nativeInputActive ? 'Xbox Controller' : 'None',
          source: nativeInputActive ? 'native-xinput' : 'browser',
          layout: gamepadEngine.getEffectiveLayout(),
          isSimulating: false
        });
      }
    } else {
      gamepadEngine.startSimulation();
      btnSimulator.classList.add('active');
      btnSimulator.textContent = 'STOP DEMO';
      showToast('SIMULATOR DEMO RUNNING', '▶');

      let angle = 0;
      const runDemoLoop = () => {
        if (!gamepadEngine.isSimulating) return;
        angle += 0.04;
        const lx = Math.cos(angle) * 0.85;
        const ly = Math.sin(angle) * 0.85;
        const rx = Math.cos(angle * 1.5) * 0.75;
        const ry = Math.sin(angle * 1.5) * 0.75;
        const triggerCycle = (Math.sin(angle * 2) + 1) / 2;

        const btnIndex = Math.floor((angle % (Math.PI * 2)) / (Math.PI / 2));
        const simulatedButtons = {
          a: btnIndex === 0,
          b: btnIndex === 1,
          y: btnIndex === 2,
          x: btnIndex === 3,
          lb: Math.sin(angle * 3) > 0.5,
          rb: Math.cos(angle * 3) > 0.5,
          lt: triggerCycle,
          rt: 1 - triggerCycle,
          dpadUp: Math.sin(angle) > 0.7,
          dpadDown: Math.sin(angle) < -0.7,
          dpadLeft: Math.cos(angle) < -0.7,
          dpadRight: Math.cos(angle) > 0.7,
          l3: Math.sin(angle * 4) > 0.85,
          r3: Math.cos(angle * 4) > 0.85,
          back: Math.sin(angle * 0.8) > 0.9,
          start: Math.cos(angle * 0.8) > 0.9,
          guide: Math.sin(angle * 0.4) > 0.95,
          touchpad: Math.cos(angle * 0.6) > 0.95
        };

        gamepadEngine.setSimulatedInput({
          buttons: simulatedButtons,
          axes: {
            leftStick: { x: lx, y: ly },
            rightStick: { x: rx, y: ry }
          }
        });

        simulatorTimer = requestAnimationFrame(runDemoLoop);
      };
      simulatorTimer = requestAnimationFrame(runDemoLoop);

      if (window.overlayAPI && window.overlayAPI.sendGamepadStatus) {
        window.overlayAPI.sendGamepadStatus({
          connected: true,
          id: 'Virtual Demo Controller',
          source: 'simulator',
          layout: gamepadEngine.getEffectiveLayout(),
          isSimulating: true
        });
      }
    }
  }

  btnSimulator.addEventListener('click', toggleSimulator);

  // Open Web Dashboard in browser
  if (btnOpenDashboard) {
    btnOpenDashboard.addEventListener('click', () => {
      if (window.overlayAPI && window.overlayAPI.openDashboard) {
        window.overlayAPI.openDashboard();
      }
    });
  }

  // Window Controls
  if (btnClose) {
    btnClose.addEventListener('click', () => {
      if (window.overlayAPI) window.overlayAPI.close();
      else window.close();
    });
  }

  if (btnMin) {
    btnMin.addEventListener('click', () => {
      if (window.overlayAPI) window.overlayAPI.minimize();
    });
  }

  // Hook up IPC events from main process / Web Dashboard remote commands
  if (window.overlayAPI) {
    window.overlayAPI.onLockToggled((locked) => {
      setLockMode(locked);
    });

    window.overlayAPI.onRemoteCommand((command, value) => {
      console.log(`[Overlay] Received remote command from Web Dashboard: ${command} =`, value);
      switch (command) {
        case 'set-opacity':
          applyOpacity(value, true, false);
          break;
        case 'set-scale':
          applyScale(value, true, false);
          break;
        case 'set-skin':
          applySkin(value, true, false);
          break;
        case 'set-layout':
          applyLayout(value, true, false);
          break;
        case 'set-border':
          applyBorderMode(value, true, false);
          break;
        case 'toggle-simulator':
          toggleSimulator();
          break;
      }
    });

    // Load persisted settings on startup
    try {
      const saved = await window.overlayAPI.getSettings();
      if (saved) {
        if (typeof saved.opacity === 'number') {
          applyOpacity(saved.opacity, false, false);
        }
        if (typeof saved.scale === 'number') {
          applyScale(saved.scale, false, false);
        }
        if (typeof saved.skin === 'string') {
          applySkin(saved.skin, false, false);
        }
        if (typeof saved.layout === 'string') {
          applyLayout(saved.layout, false, false);
        }
        if (typeof saved.hideBorder === 'boolean') {
          applyBorderMode(saved.hideBorder, false, false);
        } else {
          applyBorderMode(true, false, false);
        }
      }
    } catch (err) {
      console.warn('[App] Could not load persisted settings:', err.message);
    }
  } else {
    applyOpacity(0.95, false, false);
    applyBorderMode(true, false, false);
  }

  // Expose to window for testing
  window.gamepadEngine = gamepadEngine;
  window.controllerView = controllerView;
  window.applyOpacity = applyOpacity;
  window.applyScale = applyScale;
  window.applySkin = applySkin;
  window.applyBorderMode = applyBorderMode;
  window.applyLayout = applyLayout;
  window.setLockMode = setLockMode;
  window.showToast = showToast;
});
