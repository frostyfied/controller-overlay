// Native Desktop Control Center Client (Direct Electron IPC - 0ms Latency)
document.addEventListener('DOMContentLoaded', async () => {
  const lockCard = document.getElementById('lock-toggle-card');
  const lockBadge = document.getElementById('lock-badge');
  const lockHeading = document.getElementById('lock-heading');
  const lockDesc = document.getElementById('lock-desc');
  const btnToggleLock = document.getElementById('btn-toggle-lock');
  const btnLockIcon = document.getElementById('btn-lock-icon');
  const btnLockText = document.getElementById('btn-lock-text');

  const opacitySlider = document.getElementById('opacity-slider');
  const opacityBadge = document.getElementById('opacity-val-badge');
  const scaleSlider = document.getElementById('scale-slider');
  const scaleBadge = document.getElementById('scale-val-badge');

  const skinButtons = document.querySelectorAll('.toggle-btn[data-skin]');
  const layoutButtons = document.querySelectorAll('.seg-btn[data-layout]');
  const borderButtons = document.querySelectorAll('.seg-btn[data-border]');
  const presetButtons = document.querySelectorAll('.preset-btn');
  const btnSimToggle = document.getElementById('btn-sim-toggle');
  const btnHideToTray = document.getElementById('btn-hide-to-tray');

  const mirrorStage = document.getElementById('mirror-stage');
  const mirrorStatus = document.getElementById('mirror-status');
  const detectedModel = document.getElementById('detected-model');

  let currentState = {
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

  // Initialize Mirror Controller View
  const mirrorView = new ControllerView(mirrorStage, currentState.skin);

  function sendCommand(command, value = null) {
    if (window.controlCenterAPI && window.controlCenterAPI.sendCommand) {
      window.controlCenterAPI.sendCommand(command, value);
    }
  }

  function updateUI(state) {
    currentState = { ...currentState, ...state };

    // Update Lock Card
    if (currentState.isLocked) {
      lockCard.classList.add('locked');
      lockBadge.textContent = 'LOCKED (CLICK-THROUGH ACTIVE)';
      lockHeading.textContent = 'Gaming Click-Through Active';
      lockDesc.textContent = 'Clicks pass directly to your game without interruption. Click below to unlock if you want to reposition or resize the overlay.';
      btnLockIcon.textContent = '🔓';
      btnLockText.textContent = 'UNLOCK (SETUP MODE)';
    } else {
      lockCard.classList.remove('locked');
      lockBadge.textContent = 'SETUP MODE';
      lockHeading.textContent = 'Overlay Is Interactive (Setup Mode)';
      lockDesc.textContent = 'Clicks are currently intercepted on the overlay so you can position and resize it. Click below to lock it into click-through mode for Rocket League or any other game.';
      btnLockIcon.textContent = '🔒';
      btnLockText.textContent = 'ENABLE GAME CLICK-THROUGH';
    }

    // Update Opacity
    const opacityPct = Math.round(currentState.opacity * 100);
    opacitySlider.value = opacityPct;
    opacityBadge.textContent = `${opacityPct}%`;

    // Update Scale
    const scalePct = Math.round(currentState.scale * 100);
    scaleSlider.value = scalePct;
    scaleBadge.textContent = `${scalePct}%`;

    // Update Skin
    const effectiveSkin = (currentState.skin === 'modern' || !currentState.skin) ? 'white' : currentState.skin;
    skinButtons.forEach(btn => {
      if (btn.dataset.skin === effectiveSkin) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    mirrorView.setSkin(effectiveSkin);

    // Update Layout
    layoutButtons.forEach(btn => {
      if (btn.dataset.layout === currentState.layout) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    mirrorView.setLayout(currentState.effectiveLayout || 'xbox');

    // Update Border
    borderButtons.forEach(btn => {
      const isClean = btn.dataset.border === 'clean';
      if (isClean === currentState.hideBorder) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Update Connection / Simulator badges
    if (currentState.connected || currentState.isSimulating) {
      mirrorStatus.classList.add('connected');
      const layoutUpper = (currentState.effectiveLayout || 'xbox').toUpperCase();
      mirrorStatus.textContent = `${layoutUpper} READY`;
      detectedModel.textContent = `Controller: ${currentState.controllerId || 'Active Gamepad'}`;
    } else {
      mirrorStatus.classList.remove('connected');
      mirrorStatus.textContent = 'DISCONNECTED';
      detectedModel.textContent = 'Controller: No physical gamepad detected';
    }

    if (currentState.isSimulating) {
      btnSimToggle.classList.add('active');
      btnSimToggle.textContent = 'STOP DEMO';
    } else {
      btnSimToggle.classList.remove('active');
      btnSimToggle.textContent = 'START TEST DEMO';
    }
  }

  // --- Bind Interactive Events ---

  // Lock Toggle
  btnToggleLock.addEventListener('click', () => {
    sendCommand('set-lock', !currentState.isLocked);
  });

  // Opacity Slider
  opacitySlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value) / 100;
    opacityBadge.textContent = `${e.target.value}%`;
    sendCommand('set-opacity', val);
  });

  // Scale Slider
  scaleSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value) / 100;
    scaleBadge.textContent = `${e.target.value}%`;
    sendCommand('set-scale', val);
  });

  // Presets
  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.preset;
      const val = parseFloat(btn.dataset.val);
      if (type === 'opacity') {
        opacitySlider.value = Math.round(val * 100);
        opacityBadge.textContent = `${opacitySlider.value}%`;
        sendCommand('set-opacity', val);
      } else if (type === 'scale') {
        scaleSlider.value = Math.round(val * 100);
        scaleBadge.textContent = `${scaleSlider.value}%`;
        sendCommand('set-scale', val);
      }
    });
  });

  // Skin Buttons
  skinButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sendCommand('set-skin', btn.dataset.skin);
    });
  });

  // Layout Buttons
  layoutButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sendCommand('set-layout', btn.dataset.layout);
    });
  });

  // Border Buttons
  borderButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sendCommand('set-border', btn.dataset.border === 'clean');
    });
  });

  // Simulator Toggle
  btnSimToggle.addEventListener('click', () => {
    sendCommand('toggle-simulator');
  });

  // Hide to tray
  if (btnHideToTray) {
    btnHideToTray.addEventListener('click', () => {
      if (window.controlCenterAPI && window.controlCenterAPI.hide) {
        window.controlCenterAPI.hide();
      }
    });
  }

  // Hook into Native Electron IPC
  if (window.controlCenterAPI) {
    // 1. Fetch initial state
    const initialState = await window.controlCenterAPI.getInitialState();
    if (initialState) {
      updateUI(initialState);
    }

    // 2. Listen for live state updates
    window.controlCenterAPI.onStateUpdate((patch) => {
      updateUI(patch);
    });

    // 3. Listen for live 60fps input frames for the mirror
    window.controlCenterAPI.onInputFrame((frame) => {
      mirrorView.update(frame);
    });
  }
});
