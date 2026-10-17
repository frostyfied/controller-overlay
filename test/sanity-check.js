const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'package.json',
  'src/main/main.js',
  'src/main/settings.js',
  'src/main/server.js',
  'src/main/preload.js',
  'src/main/xinput-service.js',
  'src/server/public/index.html',
  'src/server/public/style.css',
  'src/server/public/dashboard.js',
  'src/control-center/index.html',
  'src/control-center/style.css',
  'src/control-center/control-center.js',
  'src/renderer/index.html',
  'src/renderer/css/style.css',
  'src/renderer/js/gamepad.js',
  'src/renderer/js/controller-view.js',
  'src/renderer/js/app.js'
];

console.log('--- Phase 1 File Integrity Verification ---');
let missing = 0;
for (const file of requiredFiles) {
  const fullPath = path.join(__dirname, '..', file);
  if (fs.existsSync(fullPath)) {
    console.log(`[PASS] ${file} exists (${fs.statSync(fullPath).size} bytes)`);
  } else {
    console.error(`[FAIL] ${file} is missing!`);
    missing++;
  }
}

if (missing > 0) {
  process.exit(1);
}

// Check syntax of JavaScript files
console.log('\n--- Syntax Check ---');
const jsFiles = ['src/main/main.js', 'src/main/preload.js', 'src/main/xinput-service.js', 'src/renderer/js/app.js', 'src/control-center/control-center.js'];
for (const file of jsFiles) {
  try {
    const code = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    new Function(code);
    console.log(`[PASS] Syntax valid for ${file}`);
  } catch (err) {
    // Note: preload/main might use Node.js require or electron which is normal,
    // but check if there are actual syntax parse errors
    if (err.name === 'SyntaxError') {
      console.error(`[FAIL] Syntax error in ${file}:`, err);
      process.exit(1);
    } else {
      console.log(`[PASS] Syntax parse ok for ${file}`);
    }
  }
}

console.log('\nAll Phase 1 static verification tests passed successfully!');
