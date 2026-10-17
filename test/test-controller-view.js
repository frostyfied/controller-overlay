const ControllerView = require('../src/renderer/js/controller-view.js');
const assert = require('assert');

console.log('--- Testing ControllerView Multi-Skin Layouts ---');

const dummyContainer = { innerHTML: '', querySelector: () => null };

// Test 1: Modern Skin (GamepadViewer style)
console.log('Testing Modern (GamepadViewer) skin layouts...');
const modernView = new ControllerView(dummyContainer, 'modern');

const modernXboxSvg = modernView._getModernXboxSVG();
assert(modernXboxSvg.includes('modern-skin'), 'Modern Xbox SVG must include modern-skin class');
assert(modernXboxSvg.includes('modern-xbox'), 'Modern Xbox SVG must include modern-xbox class');
assert(modernXboxSvg.includes('data-btn="a"'), 'Must have A button');
assert(modernXboxSvg.includes('glyph-a'), 'Must have green glyph A');
assert(modernXboxSvg.includes('glyph-b'), 'Must have red glyph B');
assert(modernXboxSvg.includes('glyph-x'), 'Must have blue glyph X');
assert(modernXboxSvg.includes('glyph-y'), 'Must have yellow glyph Y');
assert(modernXboxSvg.includes('modern-trigger-wing'), 'Must have protruding trigger wings');
assert(modernXboxSvg.includes('jewel-bg'), 'Must have Xbox Guide jewel');
assert(modernXboxSvg.includes('modern-dpad-cross'), 'Must have beveled D-pad cross');
assert(modernXboxSvg.includes('thumbstick-texture'), 'Must have concentric thumbstick texture');
console.log('[PASS] Modern Xbox GamepadViewer skin validated.');

const modernPsSvg = modernView._getModernPlayStationSVG();
assert(modernPsSvg.includes('modern-ps'), 'Modern PS SVG must include modern-ps class');
assert(modernPsSvg.includes('glyph-cross'), 'Must have Cross glyph');
assert(modernPsSvg.includes('glyph-circle'), 'Must have Circle glyph');
assert(modernPsSvg.includes('glyph-square'), 'Must have Square glyph');
assert(modernPsSvg.includes('glyph-triangle'), 'Must have Triangle glyph');
assert(modernPsSvg.includes('modern-touchpad'), 'Must have Touchpad');
console.log('[PASS] Modern PlayStation skin validated.');

// Test 2: Cyber Skin
console.log('Testing Cyber HUD skin layouts...');
const cyberXboxSvg = modernView._getCyberXboxSVG();
assert(cyberXboxSvg.includes('cyber-skin'), 'Cyber Xbox SVG must include cyber-skin class');
assert(cyberXboxSvg.includes('data-gauge="lt"'), 'Cyber Xbox SVG must include LT gauge');
assert(cyberXboxSvg.includes('data-gauge="rt"'), 'Cyber Xbox SVG must include RT gauge');
console.log('[PASS] Cyber HUD skin validated.');

// Test 3: Switching skins dynamically
modernView.setSkin('cyber');
assert.strictEqual(modernView.currentSkin, 'cyber');
modernView.setSkin('modern');
assert.strictEqual(modernView.currentSkin, 'modern');
console.log('[PASS] Dynamic skin switching validated.');

console.log('\nAll ControllerView skin tests passed successfully!');
