/**
 * Controller Vector HUD Renderer
 * Supports multiple skins:
 *  - 'white': GamepadViewer Official White Edition (1:1 authentic layout matching gamepadviewer.com)
 *  - 'modern' / 'dark': GamepadViewer Matte Black Edition
 *  - 'cyber': Futuristic sci-fi neon HUD with glowing accents and gradient trigger meters
 * Supports both Xbox One and PlayStation DualShock 4 layouts.
 */

class ControllerView {
  constructor(containerElement, initialSkin = 'white') {
    this.container = containerElement;
    this.currentSkin = initialSkin; // 'white' | 'modern' (or 'dark') | 'cyber'
    this.currentLayout = 'xbox'; // 'xbox' | 'playstation'
    this.maxStickOffset = 20;

    this.elements = {};
    this.render();
  }

  setSkin(skin) {
    if (this.currentSkin === skin) return;
    this.currentSkin = skin;
    this.render();
  }

  setLayout(layout) {
    if (this.currentLayout === layout) return;
    this.currentLayout = layout;
    this.render();
  }

  render() {
    let svgHtml = '';
    const isCyber = this.currentSkin === 'cyber';
    const isDark = this.currentSkin === 'dark' || this.currentSkin === 'modern-dark';
    const variant = isDark ? 'dark' : 'white';

    if (isCyber) {
      svgHtml = this.currentLayout === 'playstation' ? this._getCyberPlayStationSVG() : this._getCyberXboxSVG();
    } else {
      svgHtml = this.currentLayout === 'playstation' ? this._getModernPlayStationSVG(variant) : this._getModernXboxSVG(variant);
    }

    this.container.innerHTML = svgHtml;
    this._cacheElements();
  }

  _cacheElements() {
    this.elements = {
      // Buttons
      a: this.container.querySelector('[data-btn="a"]'),
      b: this.container.querySelector('[data-btn="b"]'),
      x: this.container.querySelector('[data-btn="x"]'),
      y: this.container.querySelector('[data-btn="y"]'),
      lb: this.container.querySelector('[data-btn="lb"]'),
      rb: this.container.querySelector('[data-btn="rb"]'),
      lt: this.container.querySelector('[data-btn="lt"]'),
      rt: this.container.querySelector('[data-btn="rt"]'),
      ltBar: this.container.querySelector('[data-gauge="lt"]'),
      rtBar: this.container.querySelector('[data-gauge="rt"]'),
      back: this.container.querySelector('[data-btn="back"]'),
      start: this.container.querySelector('[data-btn="start"]'),
      guide: this.container.querySelector('[data-btn="guide"]'),
      touchpad: this.container.querySelector('[data-btn="touchpad"]'),
      // D-Pad
      dpadUp: this.container.querySelector('[data-btn="dpadUp"]'),
      dpadDown: this.container.querySelector('[data-btn="dpadDown"]'),
      dpadLeft: this.container.querySelector('[data-btn="dpadLeft"]'),
      dpadRight: this.container.querySelector('[data-btn="dpadRight"]'),
      // Sticks
      leftStickCap: this.container.querySelector('[data-stick="left"]'),
      rightStickCap: this.container.querySelector('[data-stick="right"]'),
      l3: this.container.querySelector('[data-btn="l3"]'),
      r3: this.container.querySelector('[data-btn="r3"]')
    };
  }

  update(state) {
    if (!state) return;
    const { buttons, axes } = state;
    const el = this.elements;

    const setBtn = (element, isActive) => {
      if (!element) return;
      if (isActive) {
        if (!element.classList.contains('active')) element.classList.add('active');
      } else {
        if (element.classList.contains('active')) element.classList.remove('active');
      }
    };

    // Face buttons
    setBtn(el.a, buttons.a);
    setBtn(el.b, buttons.b);
    setBtn(el.x, buttons.x);
    setBtn(el.y, buttons.y);

    // Bumpers
    setBtn(el.lb, buttons.lb);
    setBtn(el.rb, buttons.rb);

    // Triggers
    const ltActive = buttons.lt > 0.05;
    const rtActive = buttons.rt > 0.05;
    setBtn(el.lt, ltActive);
    setBtn(el.rt, rtActive);

    // Modern trigger depression motion
    if (this.currentSkin !== 'cyber') {
      if (el.lt) {
        const pullOffset = buttons.lt * 10;
        el.lt.style.transform = `translateY(${pullOffset}px)`;
      }
      if (el.rt) {
        const pullOffset = buttons.rt * 10;
        el.rt.style.transform = `translateY(${pullOffset}px)`;
      }
    } else {
      // Cyber trigger fill meters
      if (el.ltBar) {
        const height = Math.min(100, Math.round(buttons.lt * 100));
        el.ltBar.setAttribute('height', (height * 0.42).toString());
        el.ltBar.setAttribute('y', (62 - height * 0.42).toString());
      }
      if (el.rtBar) {
        const height = Math.min(100, Math.round(buttons.rt * 100));
        el.rtBar.setAttribute('height', (height * 0.42).toString());
        el.rtBar.setAttribute('y', (62 - height * 0.42).toString());
      }
    }

    // Center buttons
    setBtn(el.back, buttons.back);
    setBtn(el.start, buttons.start);
    setBtn(el.guide, buttons.guide);
    setBtn(el.touchpad, buttons.touchpad);

    // D-Pad
    setBtn(el.dpadUp, buttons.dpadUp);
    setBtn(el.dpadDown, buttons.dpadDown);
    setBtn(el.dpadLeft, buttons.dpadLeft);
    setBtn(el.dpadRight, buttons.dpadRight);

    // Stick Clicks
    setBtn(el.l3, buttons.l3);
    setBtn(el.r3, buttons.r3);

    // Analog Sticks 2D translation
    if (el.leftStickCap && axes.leftStick) {
      const lx = axes.leftStick.x * this.maxStickOffset;
      const ly = axes.leftStick.y * this.maxStickOffset;
      el.leftStickCap.setAttribute('transform', `translate(${lx}, ${ly})`);
    }

    if (el.rightStickCap && axes.rightStick) {
      const rx = axes.rightStick.x * this.maxStickOffset;
      const ry = axes.rightStick.y * this.maxStickOffset;
      el.rightStickCap.setAttribute('transform', `translate(${rx}, ${ry})`);
    }
  }

  // =========================================================================
  // MODERN SKIN (1:1 Authentic GamepadViewer Vector Architecture)
  // =========================================================================

  _getModernXboxSVG(variant = 'white') {
    const isWhite = variant === 'white';
    const bodyColor = isWhite ? '#ebebeb' : '#141414';
    const bodyShadowColor = isWhite ? '#dedede' : '#090909';
    const bodyBorderColor = isWhite ? '#d4d4d4' : '#222222';
    const dishColor = isWhite ? '#dfdfdf' : '#181818';
    const dishBorder = isWhite ? '#cfcfcf' : '#262626';
    const stickWellColor = isWhite ? '#e6e6e6' : '#141414';
    const stickWellBorder = isWhite ? '#d8d8d8' : '#262626';

    return `
      <svg class="controller-svg modern-skin modern-xbox ${isWhite ? 'skin-white' : 'skin-dark'}" viewBox="0 0 750 630.5" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="white-jewel-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="thumbstick-texture" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#323232" />
            <stop offset="65%" stop-color="#181818" />
            <stop offset="85%" stop-color="#262626" />
            <stop offset="100%" stop-color="#111111" />
          </radialGradient>
        </defs>

        <!-- Triggers (LT & RT floating curved blades) -->
        <g class="modern-trigger-wing lt-wing" data-btn="lt">
          <path class="modern-trigger-path trigger-base" d="M 201 5.47 C 201.4 5.15, 201.8 4.85, 202.21 4.57 L 204.53 114.57 L 151.28 121.81 C 163.35 5, 194.24 10.76, 201 5.47 Z" fill="#1c1c1c" />
          <path class="modern-trigger-path trigger-cap" d="M 228 0.14 C 238.84 0.55, 240.07 11.58, 240.19 15.33 L 240.19 16.56 C 240.19 47.5, 240.19 78.5, 240.19 109.65 C 230.27 111.94, 201.66 114.95, 201.66 114.95 C 201.66 114.95, 201.62 94, 201 64.35 C 200.18 26.85, 202.21 4.57, 202.21 4.57 C 208.62 0.09, 215.77 -0.31, 228 0.14 Z" fill="#141414" />
        </g>
        <g class="modern-trigger-wing rt-wing" data-btn="rt">
          <path class="modern-trigger-path trigger-base" d="M 549.08 5.47 C 548.68 5.15, 548.28 4.85, 547.87 4.57 L 545.52 114.57 L 598.8 121.81 C 586.73 5, 555.82 10.76, 549.08 5.47 Z" fill="#1c1c1c" />
          <path class="modern-trigger-path trigger-cap" d="M 522 0.14 C 511.22 0.55, 510 11.58,509.86 15.33 L 509.86 16.56 C 509.86 47.5, 509.86 78.5, 509.86 109.65 C 519.79 111.94, 548.4 114.95, 548.4 114.95 C 548.4 114.95, 548.44 94, 549.12 64.35 C 549.92 26.85, 547.91 4.57, 547.91 4.57 C 541.45 0.09, 534.3 -0.31, 522 0.14 Z" fill="#141414" />
        </g>

        <!-- Main Controller Body: Wide-Spaced Outward Grips (GamepadViewer Silhouette) -->
        <path class="modern-body-shadow" d="
          M 664.37 214
          C 657.65 197.32, 643.83 193.12, 642.55 192
          C 630.85 181.66, 640.08 170.78, 622.6 161.3
          C 604.32 151.39, 550.6 124.3, 508.38 129.93
          C 499.16 131.16, 480.55 147.53, 467.17 147.53
          L 282.84 147.53
          C 269.46 147.53, 250.84 131.16, 241.62 129.93
          C 199.38 124.3, 145.69 151.39, 127.4 161.3
          C 109.93 170.78, 119.16 181.66, 107.46 192
          C 106.18 193.12, 92.36 197.32, 85.64 214
          C 22.89 370, -1.74 469.11, 0.09 529.13
          C 3 623.55, 76.67 630.46, 76.67 630.46
          C 113.67 621.84, 188.22 501.32, 245.21 501.32
          L 504.8 501.32
          C 561.8 501.32, 636.3 621.84, 673.34 630.46
          C 673.34 630.46, 747.02 623.55, 749.9 529.13
          C 751.77 469.11, 727.09 370, 664.37 214 Z
        " fill="${bodyShadowColor}" />

        <path class="modern-body" d="
          M 664.37 214
          C 657.65 197.32, 643.83 193.12, 642.55 192
          C 609 174, 545.1 153.81, 525.08 157.66
          C 499.08 162.66, 459.54 237.38, 436.08 237.38
          L 315.08 237.38
          C 291.65 237.38, 252.08 162.68, 226.08 157.66
          C 206.5 153.88, 140.49 174.12, 107.33 191.99
          C 106.18 192.64, 97.48 197.91, 85.64 214
          C 22.89 370, -1.74 469.11, 0.09 529.13
          C 3 623.55, 76.67 630.46, 76.67 630.46
          C 113.67 621.84, 188.22 501.32, 245.21 501.32
          L 504.8 501.32
          C 561.8 501.32, 636.3 621.84, 673.34 630.46
          C 673.34 630.46, 747.02 623.55, 749.9 529.13
          C 751.77 469.11, 727.09 370, 664.37 214 Z
        " fill="${bodyColor}" stroke="${bodyBorderColor}" stroke-width="2" />

        <!-- Top Header Plate (Trapezoidal jewel housing) -->
        <path class="modern-top-plate" d="
          M 375.61 156.5
          C 375.61 156.5, 286.7 155.43, 275.07 153.5
          L 258.68 184.03
          C 278.92 207.3, 300.27 237.35, 315.12 237.35
          L 436.12 237.35
          C 450.99 237.35, 472.32 207.35, 492.58 184.03
          L 476.2 153.5
          C 464.56 155.43, 375.61 156.5, 375.61 156.5 Z
        " fill="#181818" />
        <path class="top-plate-bevel" d="
          M 476.19 153.53
          L 472.55 146.75
          C 472.55 146.75, 469 147.5, 467.17 147.5
          L 282.84 147.5
          C 280 147.5, 276.5 146.99, 275.07 146.49
          L 271.58 153.03
          C 283.21 154.93, 372.12 156.03, 372.12 156.03
          S 464.56 155.43, 476.19 153.53 Z
        " fill="#0d0d0d" />

        <!-- Bumpers (LB & RB) -->
        <g class="modern-bumper lb-bumper" data-btn="lb">
          <path class="bumper-shadow" d="
            M 241.62 129.89
            C 199.38 124.26, 145.69 151.35, 127.4 161.26
            L 126.33 162.03
            C 126.33 162.03, 224.02 120.03, 248.33 127.65
            C 263.87 132.52, 275.55 142.98, 281.13 145.87
            L 284.55 139.53
            C 264.09 142.91, 249.47 130.92, 241.62 129.89 Z
          " fill="#0d0d0d" />
          <path class="bumper-cap" d="
            M 273.1 152.85
            C 267.52 149.96, 255.83 139.49, 240.28 134.62
            C 216.07 127.06, 119 168.71, 118.3 169
            C 113.3 176.44, 116.09 184.33, 107.46 192
            C 140.62 174.13, 206.63 153.89, 226.21 157.67
            C 235.34 159.43, 246.12 169.75, 257.29 182.43
            L 273.14 152.85 Z
          " fill="#1c1c1c" />
        </g>
        <g class="modern-bumper rb-bumper" data-btn="rb">
          <path class="bumper-shadow" d="
            M 511 134.62
            C 535.27 127.03, 631.77 169.09, 631.8 169.1
            C 631.8 169.1, 559.79 124.64, 511 134.62 Z
          " fill="#0d0d0d" />
          <path class="bumper-cap" d="
            M 642.55 192
            C 633.55 184.06, 636.91 175.84, 631.08 168.15
            C 631.08 168.15, 534.55 126.09, 510.28 133.67
            C 494.71 138.54, 483.04 149.01, 477.45 151.9
            L 494 182.42
            C 505.17 169.74, 516 159.42, 525.06 157.66
            C 545.1 153.81, 609 174, 642.55 192 Z
          " fill="#1c1c1c" />
        </g>

        <!-- Xbox Guide Jewel Button (Glowing Circular Dome with Authentic Xbox Cutout) -->
        <g class="modern-guide-jewel" data-btn="guide">
          <circle class="jewel-bg" cx="375" cy="196.41" r="32.58" fill="#ffffff" filter="url(#white-jewel-glow)" />
          <path class="jewel-cutout" d="
            M 384 182
            C 384 182, 392.93 172.56, 397.77 173.12
            C 397.05 172.42, 396.29 171.75, 395.51 171.12
            C 390.26 170.63, 378.64 175.63, 378.64 175.63
            C 378.64 175.63, 367.02 170.63, 361.77 171.12
            C 360.98 171.77, 360.22 172.44, 359.5 173.12
            C 364.34 172.56, 373.27 182, 373.27 182
            C 373.27 182, 355.53 202.89, 356.27 216.09
            C 357.5 217.4, 358.7 218.7, 359.89 220.09
            C 359.49 208.13, 375 190, 375 190
            C 375 190, 397.79 208.14, 397.35 220.13
            C 398.54 218.74, 399.74 217.44, 401.74 202.89
            C 401.74 202.89, 384 182, 384 182 Z
          " fill="#141414" />
        </g>

        <!-- View Button (Left Center) -->
        <g class="modern-center-icon-btn modern-view-btn" data-btn="back">
          <circle class="center-btn-disc" cx="322.12" cy="280.37" r="16.1" fill="#141414" stroke="#0d0d0d" stroke-width="1.2" />
          <polygon fill="#888888" points="319.6 280.27 316.57 280.27 316.57 276.48 322.04 276.48 322.04 277.8 323.84 277.8 323.84 274.74 314.95 274.74 314.95 282.13 319.6 282.13 319.6 280.27" />
          <path fill="#888888" d="M 320.35 278.43 L 320.35 286.01 L 329.35 286.01 L 329.35 278.43 Z M 327.51 284.21 L 322 284.21 L 322 280.26 L 327.47 280.26 Z" />
        </g>

        <!-- Menu Button (Right Center) -->
        <g class="modern-center-icon-btn modern-menu-btn" data-btn="start">
          <circle class="center-btn-disc" cx="430.12" cy="280.37" r="16.1" fill="#141414" stroke="#0d0d0d" stroke-width="1.2" />
          <rect fill="#888888" x="422.93" y="275.74" width="14.36" height="1.6" rx="0.5" />
          <rect fill="#888888" x="422.93" y="279.66" width="14.36" height="1.6" rx="0.5" />
          <rect fill="#888888" x="422.93" y="283.47" width="14.36" height="1.6" rx="0.5" />
        </g>

        <!-- 4-Quadrant Status LEDs (Player 1 Active) -->
        <g class="player-leds" transform="translate(366, 272)">
          <rect x="0" y="0" width="7.5" height="7.5" rx="1.2" fill="#ffffff" />
          <rect x="11.5" y="0" width="7.5" height="7.5" rx="1.2" fill="#1c1c1c" stroke="#333333" stroke-width="0.8" />
          <rect x="0" y="11.5" width="7.5" height="7.5" rx="1.2" fill="#1c1c1c" stroke="#333333" stroke-width="0.8" />
          <rect x="11.5" y="11.5" width="7.5" height="7.5" rx="1.2" fill="#1c1c1c" stroke="#333333" stroke-width="0.8" />
        </g>

        <!-- D-Pad (Recessed Dish + Bold Black Cross) -->
        <g class="modern-dpad-well">
          <circle cx="277.67" cy="401.49" r="60.62" fill="${dishColor}" stroke="${dishBorder}" stroke-width="2" />
        </g>
        <g class="modern-dpad-cross">
          <path class="dpad-cross-base" d="
            M 264.6 352
            C 264.6 350.5, 270.5 349.5, 277.67 349.5
            C 284.8 349.5, 290.7 350.5, 290.7 352
            L 290.7 388.4
            L 326.5 388.4
            C 328.5 388.4, 329.8 394.5, 329.8 401.49
            C 329.8 408.5, 328.5 414.5, 326.5 414.5
            L 290.7 414.5
            L 290.7 450.5
            C 290.7 452, 284.8 453.5, 277.67 453.5
            C 270.5 453.5, 264.6 452, 264.6 450.5
            L 264.6 414.5
            L 228.8 414.5
            C 226.8 414.5, 225.5 408.5, 225.5 401.49
            C 225.5 394.5, 226.8 388.4, 228.8 388.4
            L 264.6 388.4 Z
          " fill="#161616" stroke="#0a0a0a" stroke-width="1.8" />

          <!-- Interactive Direction Arms -->
          <path class="modern-dpad-arm arm-up" data-btn="dpadUp" d="M 265 388 L 265 352.5 C 265 351, 270.5 350, 277.67 350 C 284.8 350, 290.3 351, 290.3 352.5 L 290.3 388 Z" fill="#181818" />
          <path class="modern-dpad-arm arm-down" data-btn="dpadDown" d="M 265 415 L 265 450.5 C 265 452, 270.5 453, 277.67 453 C 284.8 453, 290.3 452, 290.3 450.5 L 290.3 415 Z" fill="#181818" />
          <path class="modern-dpad-arm arm-left" data-btn="dpadLeft" d="M 265 389 L 229 389 C 227.2 389, 226 394.5, 226 401.49 C 226 408.5, 227.2 414, 229 414 L 265 414 Z" fill="#181818" />
          <path class="modern-dpad-arm arm-right" data-btn="dpadRight" d="M 290.3 389 L 326.5 389 C 328.3 389, 329.5 394.5, 329.5 401.49 C 329.5 408.5, 328.3 414, 326.5 414 L 290.3 414 Z" fill="#181818" />

          <!-- Center Dish Pivot -->
          <circle cx="277.67" cy="401.49" r="14" fill="#121212" stroke="#222222" stroke-width="1" />
        </g>

        <!-- Left Thumbstick (Asymmetrical - Upper Left) -->
        <g class="modern-stick-well">
          <circle cx="185.47" cy="279.86" r="67.7" fill="${stickWellColor}" stroke="${stickWellBorder}" stroke-width="2" />
          <circle cx="185.47" cy="279.86" r="56.1" fill="#120b0b" />
        </g>
        <g class="modern-stick-cap" data-stick="left" data-btn="l3" transform="translate(0, 0)">
          <circle class="stick-cap-disc" cx="185.47" cy="279.86" r="41.7" fill="url(#thumbstick-texture)" stroke="#111111" stroke-width="2" />
          <circle class="stick-inner-ridge" cx="185.47" cy="279.86" r="32" fill="none" stroke="#333333" stroke-width="2.5" stroke-dasharray="3,2" />
          <circle class="stick-center-dish" cx="185.47" cy="279.86" r="25.1" fill="#151515" />
        </g>

        <!-- Right Thumbstick (Asymmetrical - Lower Right) -->
        <g class="modern-stick-well">
          <circle cx="473" cy="393.82" r="67.7" fill="${stickWellColor}" stroke="${stickWellBorder}" stroke-width="2" />
          <circle cx="473" cy="393.82" r="56.1" fill="#120b0b" />
        </g>
        <g class="modern-stick-cap" data-stick="right" data-btn="r3" transform="translate(0, 0)">
          <circle class="stick-cap-disc" cx="473" cy="393.82" r="41.7" fill="url(#thumbstick-texture)" stroke="#111111" stroke-width="2" />
          <circle class="stick-inner-ridge" cx="473" cy="393.82" r="32" fill="none" stroke="#333333" stroke-width="2.5" stroke-dasharray="3,2" />
          <circle class="stick-center-dish" cx="473" cy="393.82" r="25.1" fill="#151515" />
        </g>

        <!-- ABXY Face Buttons (Upper Right) -->
        <g class="modern-face-buttons">
          <!-- A Button (Bottom: Green) -->
          <g class="modern-btn-cluster btn-a" data-btn="a">
            <circle class="modern-btn-disc" cx="566.76" cy="330.07" r="25.2" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <text class="modern-btn-glyph glyph-a" x="566.76" y="331" text-anchor="middle" dominant-baseline="central">A</text>
          </g>

          <!-- B Button (Right: Red) -->
          <g class="modern-btn-cluster btn-b" data-btn="b">
            <circle class="modern-btn-disc" cx="617.3" cy="279.53" r="25.2" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <text class="modern-btn-glyph glyph-b" x="617.3" y="280.5" text-anchor="middle" dominant-baseline="central">B</text>
          </g>

          <!-- X Button (Left: Blue) -->
          <g class="modern-btn-cluster btn-x" data-btn="x">
            <circle class="modern-btn-disc" cx="516.22" cy="279.53" r="25.2" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <text class="modern-btn-glyph glyph-x" x="516.22" y="280.5" text-anchor="middle" dominant-baseline="central">X</text>
          </g>

          <!-- Y Button (Top: Yellow) -->
          <g class="modern-btn-cluster btn-y" data-btn="y">
            <circle class="modern-btn-disc" cx="566.76" cy="229" r="25.2" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <text class="modern-btn-glyph glyph-y" x="566.76" y="230" text-anchor="middle" dominant-baseline="central">Y</text>
          </g>
        </g>
      </svg>
    `;
  }

  _getModernPlayStationSVG(variant = 'white') {
    const isWhite = variant === 'white';
    const bodyColor = isWhite ? '#ebebeb' : '#141414';
    const bodyShadowColor = isWhite ? '#dedede' : '#090909';
    const bodyBorderColor = isWhite ? '#d4d4d4' : '#222222';
    const padBorderColor = isWhite ? '#d0d0d0' : '#282828';
    const dishColor = isWhite ? '#dfdfdf' : '#181818';
    const dishBorder = isWhite ? '#cfcfcf' : '#262626';
    const stickWellColor = isWhite ? '#e6e6e6' : '#141414';
    const stickWellBorder = isWhite ? '#d8d8d8' : '#262626';

    return `
      <svg class="controller-svg modern-skin modern-ps ${isWhite ? 'skin-white' : 'skin-dark'}" viewBox="0 0 806.2 599" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="white-ps-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="thumbstick-texture" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#323232" />
            <stop offset="65%" stop-color="#181818" />
            <stop offset="85%" stop-color="#262626" />
            <stop offset="100%" stop-color="#111111" />
          </radialGradient>
        </defs>

        <!-- Triggers (L2 / R2) -->
        <g class="modern-trigger-wing l2-wing" data-btn="lt">
          <path class="modern-trigger-path" d="M 160 50 C 150 25, 170 10, 195 10 C 220 10, 230 25, 230 50 L 225 90 L 165 90 Z" fill="#1c1c1c" />
        </g>
        <g class="modern-trigger-wing r2-wing" data-btn="rt">
          <path class="modern-trigger-path" d="M 646 50 C 656 25, 636 10, 611 10 C 586 10, 576 25, 576 50 L 581 90 L 641 90 Z" fill="#1c1c1c" />
        </g>

        <!-- Bumpers (L1 / R1) -->
        <path class="modern-bumper l1-bumper" data-btn="lb" d="
          M 108.9 116.8
          L 108.9 109.9
          C 108.9 109.9, 122.6 101.5, 160.3 101.5
          C 198 101.5, 207.8 104.4, 207.8 104.4
          L 207.8 115.4
          C 200.1 114.1, 186.6 112.8, 163.7 112.8
          C 135.2 112.9, 117.8 115.2, 108.9 116.8 Z
        " fill="#1c1c1c" />
        <path class="modern-bumper r1-bumper" data-btn="rb" d="
          M 697.1 116.8
          L 697.1 109.9
          C 697.1 109.9, 683.4 101.5, 645.7 101.5
          C 608 101.5, 598.2 104.4, 598.2 104.4
          L 598.2 115.4
          C 605.9 114.1, 619.4 112.8, 642.3 112.8
          C 670.8 112.9, 688.2 115.2, 697.1 116.8 Z
        " fill="#1c1c1c" />

        <!-- DualShock 4 Controller Body (GamepadViewer Silhouette) -->
        <path class="modern-body-shadow" d="
          M 714 200
          C 700 160, 665 140, 610 135
          L 550 135
          L 540 125
          C 530 115, 276 115, 266 125
          L 256 135
          L 196 135
          C 141 140, 106 160, 92 200
          C 50 320, 20 440, 32 505
          C 42 565, 95 585, 135 580
          C 175 575, 240 450, 290 420
          C 340 395, 466 395, 516 420
          C 566 450, 631 575, 671 580
          C 711 585, 764 565, 774 505
          C 786 440, 756 320, 714 200 Z
        " fill="${bodyShadowColor}" />

        <path class="modern-body" d="
          M 714 200
          C 700 160, 665 140, 610 135
          L 550 135
          L 540 125
          C 530 115, 276 115, 266 125
          L 256 135
          L 196 135
          C 141 140, 106 160, 92 200
          C 50 320, 20 440, 32 505
          C 42 565, 95 585, 135 580
          C 175 575, 240 450, 290 420
          C 340 395, 466 395, 516 420
          C 566 450, 631 575, 671 580
          C 711 585, 764 565, 774 505
          C 786 440, 756 320, 714 200 Z
        " fill="${bodyColor}" stroke="${bodyBorderColor}" stroke-width="2" />

        <!-- Center Touchpad -->
        <g class="modern-touchpad" data-btn="touchpad">
          <rect class="touchpad-surface" x="275.5" y="124.3" width="255" height="144.8" rx="14" fill="#1a1a1a" stroke="${padBorderColor}" stroke-width="1.5" />
          <line x1="403" y1="130" x2="403" y2="260" stroke="#252525" stroke-dasharray="3,3" />
        </g>

        <!-- Share & Options Buttons -->
        <g class="modern-center-icon-btn modern-share-btn" data-btn="back">
          <rect x="228" y="145" width="22" height="42" rx="10" fill="#141414" stroke="#0a0a0a" stroke-width="1" />
          <text x="239" y="138" font-family="'Segoe UI', sans-serif" font-size="9" font-weight="700" fill="#888" text-anchor="middle">SHARE</text>
        </g>
        <g class="modern-center-icon-btn modern-options-btn" data-btn="start">
          <rect x="556" y="145" width="22" height="42" rx="10" fill="#141414" stroke="#0a0a0a" stroke-width="1" />
          <text x="567" y="138" font-family="'Segoe UI', sans-serif" font-size="9" font-weight="700" fill="#888" text-anchor="middle">OPTIONS</text>
        </g>

        <!-- D-Pad (Upper Left) -->
        <circle cx="153.8" cy="244.8" r="75" fill="${dishColor}" stroke="${dishBorder}" stroke-width="2" />
        <g class="modern-ps-dpad">
          <path class="modern-dpad-arm arm-up" data-btn="dpadUp" d="M 145 190 H 162.8 A 1.12 1.12 0 0 0 163.6 188.1 L 154.7 178.6 A 1.15 1.15 0 0 0 153 178.6 L 144.1 188.1 A 1.17 1.17 0 0 0 145 190 Z" fill="#181818" />
          <path class="modern-dpad-arm arm-down" data-btn="dpadDown" d="M 162.8 299.6 H 145 A 1.12 1.12 0 0 0 144.2 301.5 L 153.1 311 A 1.15 1.15 0 0 0 154.8 311 L 163.7 301.5 A 1.17 1.17 0 0 0 162.8 299.6 Z" fill="#181818" />
          <path class="modern-dpad-arm arm-left" data-btn="dpadLeft" d="M 98.7 234.6 L 89.2 243.5 A 1.15 1.15 0 0 0 89.2 245.2 L 98.7 254.1 A 1.12 1.12 0 0 0 100.6 253.3 V 235.5 A 1.15 1.15 0 0 0 98.7 234.6 Z" fill="#181818" />
          <path class="modern-dpad-arm arm-right" data-btn="dpadRight" d="M 208.9 254.1 L 218.4 245.2 A 1.15 1.15 0 0 0 218.4 243.5 L 208.9 234.6 A 1.12 1.12 0 0 0 207 235.4 V 253.2 A 1.15 1.15 0 0 0 208.9 254.1 Z" fill="#181818" />
        </g>

        <!-- Face Buttons (Upper Right) -->
        <circle cx="652.4" cy="244.8" r="75" fill="${dishColor}" stroke="${dishBorder}" stroke-width="2" />
        <g class="modern-ps-face-buttons">
          <!-- Cross (Bottom: Blue) -->
          <g class="modern-btn-cluster btn-ps-cross" data-btn="a">
            <circle class="modern-btn-disc" cx="652.3" cy="302.4" r="23" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <path class="modern-ps-glyph glyph-cross" d="M 643 293 L 661.6 311.6 M 661.6 293 L 643 311.6" stroke="#3498db" stroke-width="4.5" stroke-linecap="round" />
          </g>
          <!-- Circle (Right: Red) -->
          <g class="modern-btn-cluster btn-ps-circle" data-btn="b">
            <circle class="modern-btn-disc" cx="709.9" cy="244.8" r="23" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <circle class="modern-ps-glyph glyph-circle" cx="709.9" cy="244.8" r="11" fill="none" stroke="#e74c3c" stroke-width="4.5" />
          </g>
          <!-- Square (Left: Pink) -->
          <g class="modern-btn-cluster btn-ps-square" data-btn="x">
            <circle class="modern-btn-disc" cx="594.8" cy="244.8" r="23" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <rect class="modern-ps-glyph glyph-square" x="585" y="235" width="19.6" height="19.6" rx="2" fill="none" stroke="#ff007f" stroke-width="4.5" />
          </g>
          <!-- Triangle (Top: Green) -->
          <g class="modern-btn-cluster btn-ps-triangle" data-btn="y">
            <circle class="modern-btn-disc" cx="652.3" cy="187.3" r="23" fill="#141414" stroke="#0a0a0a" stroke-width="1.5" />
            <path class="modern-ps-glyph glyph-triangle" d="M 652.3 175 L 663.5 197 L 641.1 197 Z" fill="none" stroke="#2ecc71" stroke-width="4" stroke-linejoin="round" />
          </g>
        </g>

        <!-- Symmetrical Thumbsticks -->
        <g class="modern-stick-well">
          <circle cx="274.8" cy="356" r="68" fill="${stickWellColor}" stroke="${stickWellBorder}" stroke-width="2" />
          <circle cx="274.8" cy="356" r="51.5" fill="#120b0b" />
        </g>
        <g class="modern-stick-cap" data-stick="left" data-btn="l3" transform="translate(0, 0)">
          <circle class="stick-cap-disc" cx="274.8" cy="356" r="41.7" fill="url(#thumbstick-texture)" stroke="#111111" stroke-width="2" />
          <circle class="stick-inner-ridge" cx="274.8" cy="356" r="32" fill="none" stroke="#333333" stroke-width="2.5" stroke-dasharray="3,2" />
          <circle class="stick-center-dish" cx="274.8" cy="356" r="25.1" fill="#151515" />
        </g>

        <g class="modern-stick-well">
          <circle cx="531.4" cy="356" r="68" fill="${stickWellColor}" stroke="${stickWellBorder}" stroke-width="2" />
          <circle cx="531.4" cy="356" r="51.5" fill="#120b0b" />
        </g>
        <g class="modern-stick-cap" data-stick="right" data-btn="r3" transform="translate(0, 0)">
          <circle class="stick-cap-disc" cx="531.4" cy="356" r="41.7" fill="url(#thumbstick-texture)" stroke="#111111" stroke-width="2" />
          <circle class="stick-inner-ridge" cx="531.4" cy="356" r="32" fill="none" stroke="#333333" stroke-width="2.5" stroke-dasharray="3,2" />
          <circle class="stick-center-dish" cx="531.4" cy="356" r="25.1" fill="#151515" />
        </g>

        <!-- PS Home Button -->
        <g class="modern-guide-jewel" data-btn="guide">
          <circle class="jewel-bg" cx="403.1" cy="362" r="18" fill="#141414" stroke="#222" stroke-width="1.5" filter="url(#white-ps-glow)" />
          <text x="403.1" y="366" font-family="'Segoe UI', sans-serif" font-size="12" font-weight="900" fill="#ffffff" text-anchor="middle">PS</text>
        </g>
      </svg>
    `;
  }

  // =========================================================================
  // CYBER HUD SKIN (Futuristic Sci-Fi Neon)
  // =========================================================================

  _getCyberXboxSVG() {
    return `
      <svg class="controller-svg cyber-skin xbox-layout" viewBox="0 0 580 400" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="body-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#141a29" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#0a0e17" stop-opacity="0.98" />
          </linearGradient>
          <linearGradient id="trigger-grad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#00f2fe" />
            <stop offset="100%" stop-color="#9d4edd" />
          </linearGradient>
        </defs>

        <g class="trigger-group lt-group" data-btn="lt">
          <rect class="trigger-box" x="110" y="20" width="55" height="46" rx="6" />
          <rect class="trigger-gauge" data-gauge="lt" x="113" y="62" width="49" height="0" rx="3" fill="url(#trigger-grad)" />
          <text class="trigger-label" x="137" y="44" text-anchor="middle">LT</text>
        </g>
        <g class="trigger-group rt-group" data-btn="rt">
          <rect class="trigger-box" x="415" y="20" width="55" height="46" rx="6" />
          <rect class="trigger-gauge" data-gauge="rt" x="418" y="62" width="49" height="0" rx="3" fill="url(#trigger-grad)" />
          <text class="trigger-label" x="442" y="44" text-anchor="middle">RT</text>
        </g>

        <rect class="bumper-btn lb-btn" data-btn="lb" x="100" y="74" width="90" height="26" rx="8" />
        <text class="bumper-label" x="145" y="91" text-anchor="middle">LB</text>
        <rect class="bumper-btn rb-btn" data-btn="rb" x="390" y="74" width="90" height="26" rx="8" />
        <text class="bumper-label" x="435" y="91" text-anchor="middle">RB</text>

        <!-- Outward Flared Cyber Controller Body -->
        <path class="controller-body" d="
          M 215 75
          L 365 75
          C 395 75, 430 82, 465 95
          C 488 105, 508 128, 520 162
          C 532 202, 526 258, 506 312
          C 494 344, 482 364, 464 364
          C 442 364, 422 334, 396 288
          C 376 252, 342 225, 290 225
          C 238 225, 204 252, 184 288
          C 158 334, 138 364, 116 364
          C 98 364, 86 344, 74 312
          C 54 258, 48 202, 60 162
          C 72 128, 92 105, 115 95
          C 150 82, 185 75, 215 75 Z
        " fill="url(#body-grad)" />

        <path class="body-seam" d="M 145 105 C 165 170, 165 250, 140 345" />
        <path class="body-seam" d="M 435 105 C 415 170, 415 250, 440 345" />

        <g class="stick-pod left-stick-pod">
          <circle class="stick-ring" cx="170" cy="165" r="38" />
          <circle class="stick-center-dot" cx="170" cy="165" r="3" />
          <g class="stick-cap" data-stick="left" data-btn="l3">
            <circle class="stick-cap-outer" cx="170" cy="165" r="26" />
            <circle class="stick-cap-inner" cx="170" cy="165" r="19" />
            <path class="stick-grip" d="M 170 143 L 170 147 M 170 183 L 170 187 M 148 165 L 152 165 M 188 165 L 192 165" />
            <text class="stick-text" x="170" y="169" text-anchor="middle">LS</text>
          </g>
        </g>

        <g class="stick-pod right-stick-pod">
          <circle class="stick-ring" cx="360" cy="245" r="38" />
          <circle class="stick-center-dot" cx="360" cy="245" r="3" />
          <g class="stick-cap" data-stick="right" data-btn="r3">
            <circle class="stick-cap-outer" cx="360" cy="245" r="26" />
            <circle class="stick-cap-inner" cx="360" cy="245" r="19" />
            <path class="stick-grip" d="M 360 223 L 360 227 M 360 263 L 360 267 M 338 245 L 342 245 M 378 245 L 382 245" />
            <text class="stick-text" x="360" y="249" text-anchor="middle">RS</text>
          </g>
        </g>

        <g class="dpad-group" transform="translate(215, 250)">
          <circle class="dpad-backing" cx="0" cy="0" r="34" />
          <path class="dpad-arm dpad-up" data-btn="dpadUp" d="M -9 -11 L 0 -27 L 9 -11 Z" />
          <path class="dpad-arm dpad-down" data-btn="dpadDown" d="M -9 11 L 0 27 L 9 11 Z" />
          <path class="dpad-arm dpad-left" data-btn="dpadLeft" d="M -11 -9 L -27 0 L -11 9 Z" />
          <path class="dpad-arm dpad-right" data-btn="dpadRight" d="M 11 -9 L 27 0 L 11 9 Z" />
          <circle class="dpad-center" cx="0" cy="0" r="7" />
        </g>

        <g class="face-buttons-group">
          <g class="btn-group btn-a" data-btn="a">
            <circle class="btn-face btn-face-a" cx="415" cy="190" r="16" />
            <text class="btn-text" x="415" y="196" text-anchor="middle">A</text>
          </g>
          <g class="btn-group btn-b" data-btn="b">
            <circle class="btn-face btn-face-b" cx="450" cy="155" r="16" />
            <text class="btn-text" x="450" y="161" text-anchor="middle">B</text>
          </g>
          <g class="btn-group btn-x" data-btn="x">
            <circle class="btn-face btn-face-x" cx="380" cy="155" r="16" />
            <text class="btn-text" x="380" y="161" text-anchor="middle">X</text>
          </g>
          <g class="btn-group btn-y" data-btn="y">
            <circle class="btn-face btn-face-y" cx="415" cy="120" r="16" />
            <text class="btn-text" x="415" y="126" text-anchor="middle">Y</text>
          </g>
        </g>

        <circle class="center-btn view-btn" data-btn="back" cx="245" cy="145" r="9" />
        <path class="icon-view" d="M 241 142 h 5 v 5 h -5 z M 244 145 h 5 v 5 h -5 z" fill="none" stroke="currentColor" stroke-width="1.2" />

        <circle class="center-btn menu-btn" data-btn="start" cx="335" cy="145" r="9" />
        <path class="icon-menu" d="M 330 142 h 10 M 330 145 h 10 M 330 148 h 10" stroke="currentColor" stroke-width="1.5" />

        <g class="guide-group" data-btn="guide">
          <circle class="guide-circle" cx="290" cy="125" r="16" />
          <path class="xbox-x" d="
            M 281 118 C 285 124, 287 127, 290 133
            M 299 118 C 295 124, 293 127, 290 133
            M 279 130 C 284 128, 287 127, 290 126
            M 301 130 C 296 128, 293 127, 290 126
          " fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
        </g>
      </svg>
    `;
  }

  _getCyberPlayStationSVG() {
    return `
      <svg class="controller-svg cyber-skin ps-layout" viewBox="0 0 580 400" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="ps-body-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#141a29" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#0a0e17" stop-opacity="0.98" />
          </linearGradient>
          <linearGradient id="ps-trigger-grad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#3a86ff" />
            <stop offset="100%" stop-color="#ff007f" />
          </linearGradient>
        </defs>

        <g class="trigger-group l2-group" data-btn="lt">
          <rect class="trigger-box" x="110" y="20" width="55" height="46" rx="6" />
          <rect class="trigger-gauge" data-gauge="lt" x="113" y="62" width="49" height="0" rx="3" fill="url(#ps-trigger-grad)" />
          <text class="trigger-label" x="137" y="44" text-anchor="middle">L2</text>
        </g>
        <g class="trigger-group r2-group" data-btn="rt">
          <rect class="trigger-box" x="415" y="20" width="55" height="46" rx="6" />
          <rect class="trigger-gauge" data-gauge="rt" x="418" y="62" width="49" height="0" rx="3" fill="url(#ps-trigger-grad)" />
          <text class="trigger-label" x="442" y="44" text-anchor="middle">R2</text>
        </g>

        <rect class="bumper-btn l1-btn" data-btn="lb" x="100" y="74" width="90" height="26" rx="8" />
        <text class="bumper-label" x="145" y="91" text-anchor="middle">L1</text>
        <rect class="bumper-btn r1-btn" data-btn="rb" x="390" y="74" width="90" height="26" rx="8" />
        <text class="bumper-label" x="435" y="91" text-anchor="middle">R1</text>

        <!-- Outward Flared PlayStation Cyber Body -->
        <path class="controller-body" d="
          M 205 75
          L 375 75
          C 410 75, 445 85, 475 105
          C 502 125, 520 155, 525 195
          C 530 245, 520 295, 498 340
          C 485 365, 472 375, 452 375
          C 432 375, 412 345, 388 300
          C 368 260, 338 232, 290 232
          C 242 232, 212 260, 192 300
          C 168 345, 148 375, 128 375
          C 108 375, 95 365, 82 340
          C 60 295, 50 245, 55 195
          C 60 155, 78 125, 105 105
          C 135 85, 170 75, 205 75 Z
        " fill="url(#ps-body-grad)" />

        <g class="touchpad-group" data-btn="touchpad">
          <rect class="touchpad-rect" x="215" y="85" width="150" height="75" rx="8" />
          <line class="touchpad-grid" x1="290" y1="90" x2="290" y2="155" />
          <text class="touchpad-label" x="290" y="127" text-anchor="middle">TOUCHPAD</text>
        </g>

        <ellipse class="center-btn share-btn" data-btn="back" cx="198" cy="112" rx="5" ry="9" />
        <ellipse class="center-btn options-btn" data-btn="start" cx="382" cy="112" rx="5" ry="9" />

        <g class="dpad-group" transform="translate(150, 185)">
          <circle class="dpad-backing" cx="0" cy="0" r="36" />
          <path class="dpad-arm dpad-up" data-btn="dpadUp" d="M -8 -11 L 0 -28 L 8 -11 Z" />
          <path class="dpad-arm dpad-down" data-btn="dpadDown" d="M -8 11 L 0 28 L 8 11 Z" />
          <path class="dpad-arm dpad-left" data-btn="dpadLeft" d="M -11 -8 L -28 0 L -11 8 Z" />
          <path class="dpad-arm dpad-right" data-btn="dpadRight" d="M 11 -8 L 28 0 L 11 8 Z" />
          <circle class="dpad-center" cx="0" cy="0" r="8" />
        </g>

        <g class="face-buttons-group">
          <g class="btn-group btn-ps-cross" data-btn="a">
            <circle class="btn-face btn-face-ps-cross" cx="430" cy="225" r="16" />
            <path class="ps-glyph ps-cross" d="M 425 220 L 435 230 M 435 220 L 425 230" stroke="#3a86ff" stroke-width="2.5" stroke-linecap="round" />
          </g>
          <g class="btn-group btn-ps-circle" data-btn="b">
            <circle class="btn-face btn-face-ps-circle" cx="465" cy="190" r="16" />
            <circle class="ps-glyph ps-circle" cx="465" cy="190" r="6" fill="none" stroke="#ff3366" stroke-width="2.5" />
          </g>
          <g class="btn-group btn-ps-square" data-btn="x">
            <circle class="btn-face btn-face-ps-square" cx="395" cy="190" r="16" />
            <rect class="ps-glyph ps-square" x="390" y="185" width="10" height="10" fill="none" stroke="#ff007f" stroke-width="2.5" />
          </g>
          <g class="btn-group btn-ps-triangle" data-btn="y">
            <circle class="btn-face btn-face-ps-triangle" cx="430" cy="155" r="16" />
            <path class="ps-glyph ps-triangle" d="M 430 149 L 436 159 L 424 159 Z" fill="none" stroke="#00f59b" stroke-width="2.2" />
          </g>
        </g>

        <g class="stick-pod left-stick-pod">
          <circle class="stick-ring" cx="225" cy="245" r="38" />
          <circle class="stick-center-dot" cx="225" cy="245" r="3" />
          <g class="stick-cap" data-stick="left" data-btn="l3">
            <circle class="stick-cap-outer" cx="225" cy="245" r="26" />
            <circle class="stick-cap-inner" cx="225" cy="245" r="19" />
            <path class="stick-grip" d="M 225 223 L 225 227 M 225 263 L 225 267 M 203 245 L 207 245 M 243 245 L 247 245" />
            <text class="stick-text" x="225" y="249" text-anchor="middle">L3</text>
          </g>
        </g>

        <g class="stick-pod right-stick-pod">
          <circle class="stick-ring" cx="355" cy="245" r="38" />
          <circle class="stick-center-dot" cx="355" cy="245" r="3" />
          <g class="stick-cap" data-stick="right" data-btn="r3">
            <circle class="stick-cap-outer" cx="355" cy="245" r="26" />
            <circle class="stick-cap-inner" cx="355" cy="245" r="19" />
            <path class="stick-grip" d="M 355 223 L 355 227 M 355 263 L 355 267 M 333 245 L 337 245 M 373 245 L 377 245" />
            <text class="stick-text" x="355" y="249" text-anchor="middle">R3</text>
          </g>
        </g>

        <g class="guide-group ps-home-group" data-btn="guide">
          <circle class="guide-circle" cx="290" cy="205" r="13" />
          <text class="ps-home-label" x="290" y="209" text-anchor="middle">PS</text>
        </g>
      </svg>
    `;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ControllerView;
}
