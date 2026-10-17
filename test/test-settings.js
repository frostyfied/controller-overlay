const SettingsManager = require('../src/main/settings.js');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('--- Testing SettingsManager Persistence ---');

const testFilePath = path.join(__dirname, 'test-overlay-settings.json');
if (fs.existsSync(testFilePath)) {
  fs.unlinkSync(testFilePath);
}

// Test 1: Defaults
const manager = new SettingsManager(testFilePath);
const defaults = manager.get();
assert.strictEqual(defaults.opacity, 0.95);
assert.strictEqual(defaults.scale, 1.0);
assert.strictEqual(defaults.layout, 'auto');
assert.strictEqual(defaults.skin, 'modern');
assert.strictEqual(defaults.hideBorder, true);
assert.strictEqual(defaults.bounds.width, 620);
assert.strictEqual(defaults.bounds.height, 480);
console.log('[PASS] Default settings initialized correctly.');

// Test 2: Saving custom settings
manager.save({
  opacity: 0.75,
  scale: 0.8,
  layout: 'playstation',
  skin: 'cyber',
  hideBorder: false,
  bounds: { x: 150, y: 250, width: 500, height: 400 }
});

assert(fs.existsSync(testFilePath), 'Settings file must be created on disk');

// Test 3: Reloading saved file in new instance
const reloaded = new SettingsManager(testFilePath);
const saved = reloaded.get();
assert.strictEqual(saved.opacity, 0.75, 'Opacity must persist');
assert.strictEqual(saved.scale, 0.8, 'Scale must persist');
assert.strictEqual(saved.layout, 'playstation', 'Layout must persist');
assert.strictEqual(saved.skin, 'cyber', 'Skin must persist');
assert.strictEqual(saved.hideBorder, false, 'HideBorder must persist');
assert.strictEqual(saved.bounds.x, 150, 'Window X coordinate must persist');
assert.strictEqual(saved.bounds.y, 250, 'Window Y coordinate must persist');
assert.strictEqual(saved.bounds.width, 500, 'Window width must persist');
assert.strictEqual(saved.bounds.height, 400, 'Window height must persist');
console.log('[PASS] Settings successfully written to and read from disk.');

// Test 4: Partial patch updates (e.g. only opacity updated)
reloaded.save({ opacity: 0.6 });
const patched = reloaded.get();
assert.strictEqual(patched.opacity, 0.6);
assert.strictEqual(patched.scale, 0.8, 'Other fields must remain intact');
assert.strictEqual(patched.layout, 'playstation', 'Other fields must remain intact');
console.log('[PASS] Partial patch updates verified.');

// Clean up test file
if (fs.existsSync(testFilePath)) {
  fs.unlinkSync(testFilePath);
}

console.log('\nAll Phase 5 SettingsManager tests passed successfully!');
