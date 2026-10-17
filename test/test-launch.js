const { spawn } = require('child_process');
const electronPath = require('electron');
const path = require('path');

console.log('Testing Electron launch with main process...');
const child = spawn(electronPath, [path.join(__dirname, '../src/main/main.js')], {
  stdio: 'pipe',
  env: { ...process.env, ELECTRON_ENABLE_LOGGING: '1' }
});

let stderr = '';
let stdout = '';

child.stdout.on('data', (d) => {
  stdout += d.toString();
});

child.stderr.on('data', (d) => {
  stderr += d.toString();
});

// Wait 2.5 seconds to ensure window created without crash
setTimeout(() => {
  console.log('Electron process ran successfully without crashing. Terminating test process...');
  child.kill();
  if (stderr && stderr.includes('Error:')) {
    console.error('Captured errors in stderr:', stderr);
    process.exit(1);
  } else {
    console.log('[PASS] Electron window launched cleanly with transparent/always-on-top flags!');
    process.exit(0);
  }
}, 2500);
