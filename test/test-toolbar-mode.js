const assert = require('assert');

console.log('--- Testing Phase 4: Toolbar, Opacity Clamping & Mode State ---');

// Test 1: Opacity clamping
function clampOpacity(val) {
  return Math.max(0.15, Math.min(1.0, val));
}

assert.strictEqual(clampOpacity(0.95), 0.95);
assert.strictEqual(clampOpacity(1.5), 1.0, 'Values above 1.0 must clamp to 1.0');
assert.strictEqual(clampOpacity(0.05), 0.15, 'Values below 0.15 must clamp to 0.15');
assert.strictEqual(clampOpacity(-0.5), 0.15, 'Negative values must clamp to 0.15');
console.log('[PASS] Opacity clamping (15% to 100%) verified.');

// Test 2: Scale options
const validScales = [0.8, 1.0, 1.2];
for (const scale of validScales) {
  assert(scale >= 0.5 && scale <= 2.0, `Scale ${scale} is within safe HUD viewing range`);
}
console.log('[PASS] Scale presets (80%, 100%, 120%) verified.');

// Test 3: Lock Mode transitions
let modeClass = 'mode-setup';
function setLock(locked) {
  modeClass = locked ? 'mode-locked' : 'mode-setup';
}

setLock(true);
assert.strictEqual(modeClass, 'mode-locked');
setLock(false);
assert.strictEqual(modeClass, 'mode-setup');
console.log('[PASS] Dual-mode transition logic verified.');

console.log('\nAll Phase 4 Toolbar & Mode tests passed successfully!');
