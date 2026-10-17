const GamepadEngine = require('../src/renderer/js/gamepad.js');
const assert = require('assert');

console.log('--- Testing GamepadEngine & Detection Logic ---');

const engine = new GamepadEngine({ deadzone: 0.1 });

// Test 1: Detection tests
console.log('Testing auto-detection patterns...');
const testCases = [
  { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', expected: 'xbox' },
  { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)', expected: 'xbox' },
  { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', expected: 'playstation' },
  { id: 'Sony Interactive Entertainment Wireless Controller (Vendor: 054c Product: 0df2)', expected: 'playstation' },
  { id: 'Wireless Controller', expected: 'playstation' },
  { id: 'Generic USB Gamepad', expected: 'xbox' } // PC default fallback
];

for (const tc of testCases) {
  const detected = engine._detectGamepadType(tc.id);
  assert.strictEqual(detected, tc.expected, `Expected ${tc.expected} for "${tc.id}", got ${detected}`);
  console.log(`[PASS] Correctly detected "${tc.id}" => ${detected}`);
}

// Test 2: Deadzone logic
console.log('\nTesting deadzone filtering...');
assert.strictEqual(engine._applyDeadzone(0.05), 0.0, 'Inputs within deadzone (0.05 < 0.1) should clamp to 0');
assert.strictEqual(engine._applyDeadzone(-0.08), 0.0, 'Negative inputs within deadzone should clamp to 0');
const scaled = engine._applyDeadzone(0.55);
assert(scaled > 0.4 && scaled < 0.6, `Expected scaled value around 0.5, got ${scaled}`);
assert.strictEqual(engine._applyDeadzone(1.0), 1.0, 'Max input 1.0 should remain 1.0');
assert.strictEqual(engine._applyDeadzone(-1.0), -1.0, 'Min input -1.0 should remain -1.0');
console.log('[PASS] Deadzone calculations verified.');

// Test 3: Manual override logic
console.log('\nTesting layout override...');
engine.detectedType = 'playstation';
assert.strictEqual(engine.getEffectiveLayout(), 'playstation', 'Auto should yield detected type');

engine.setLayoutOverride('xbox');
assert.strictEqual(engine.getEffectiveLayout(), 'xbox', 'Manual override to xbox should take precedence');

engine.setLayoutOverride('playstation');
assert.strictEqual(engine.getEffectiveLayout(), 'playstation', 'Manual override to playstation should take precedence');

engine.setLayoutOverride('auto');
assert.strictEqual(engine.getEffectiveLayout(), 'playstation', 'Resetting to auto should revert to detected');
console.log('[PASS] Layout overrides verified.');

// Test 4: Simulation mode
console.log('\nTesting simulator mode...');
let stateReceived = null;
engine.onStateChange = (state) => {
  stateReceived = state;
};

engine.startSimulation();
engine.setSimulatedInput({
  buttons: { a: true, rt: 0.85, dpadUp: true },
  axes: { leftStick: { x: 0.7, y: -0.9 } }
});

assert.strictEqual(engine.simulatedState.buttons.a, true);
assert.strictEqual(engine.simulatedState.buttons.rt, 0.85);
assert.strictEqual(engine.simulatedState.axes.leftStick.x, 0.7);
assert.strictEqual(engine.simulatedState.axes.leftStick.y, -0.9);
console.log('[PASS] Simulation inputs verified.');

console.log('\nAll Phase 2 GamepadEngine tests passed successfully!');
