const DashboardServer = require('../src/main/server.js');
const http = require('http');
const WebSocket = require('ws');
const assert = require('assert');

console.log('--- Testing DashboardServer & WebSocket Sync ---');

const testPort = 4949; // Use distinct port for automated testing
const server = new DashboardServer({ port: testPort });

server.start().then(async (url) => {
  console.log(`[PASS] Server started at ${url}`);

  // Test 1: HTTP GET /
  const getIndex = () => new Promise((resolve, reject) => {
    http.get(`http://localhost:${testPort}/`, (res) => {
      assert.strictEqual(res.statusCode, 200);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        assert(data.includes('CONTROLLER OVERLAY'), 'index.html must include title');
        resolve();
      });
    }).on('error', reject);
  });

  await getIndex();
  console.log('[PASS] HTTP GET / returned index.html successfully.');

  // Test 2: HTTP GET /shared/controller-view.js
  const getShared = () => new Promise((resolve, reject) => {
    http.get(`http://localhost:${testPort}/shared/controller-view.js`, (res) => {
      assert.strictEqual(res.statusCode, 200);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        assert(data.includes('class ControllerView'), 'shared script must be valid ControllerView');
        resolve();
      });
    }).on('error', reject);
  });

  await getShared();
  console.log('[PASS] HTTP GET /shared/controller-view.js served correctly.');

  // Test 2b: HTTP GET /shared/gamepad.js
  const getSharedGamepad = () => new Promise((resolve, reject) => {
    http.get(`http://localhost:${testPort}/shared/gamepad.js`, (res) => {
      assert.strictEqual(res.statusCode, 200);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        assert(data.includes('class GamepadEngine'), 'shared script must be valid GamepadEngine');
        resolve();
      });
    }).on('error', reject);
  });

  await getSharedGamepad();
  console.log('[PASS] HTTP GET /shared/gamepad.js served correctly.');

  // Test 2c: HTTP GET /overlay
  const getOverlay = () => new Promise((resolve, reject) => {
    http.get(`http://localhost:${testPort}/overlay`, (res) => {
      assert.strictEqual(res.statusCode, 200);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        assert(data.includes('OBS Browser Source'), 'must serve overlay.html');
        resolve();
      });
    }).on('error', reject);
  });

  await getOverlay();
  console.log('[PASS] HTTP GET /overlay route served correctly.');

  // Test 3: WebSocket Connection & Command Handling
  const testWS = () => new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:${testPort}`);
    let receivedInit = false;

    server.onCommand((command, value) => {
      assert.strictEqual(command, 'set-opacity');
      assert.strictEqual(value, 0.7);
      ws.close();
      resolve();
    });

    ws.on('open', () => {
      // Send a test command from the client
      ws.send(JSON.stringify({ command: 'set-opacity', value: 0.7 }));
    });

    ws.on('message', (raw) => {
      const msg = JSON.parse(raw);
      if (msg.type === 'state:init') {
        receivedInit = true;
        assert(msg.data.skin, 'Init message must contain skin');
        assert(typeof msg.data.opacity === 'number', 'Init message must contain opacity');
      }
    });

    ws.on('error', reject);
  });

  await testWS();
  console.log('[PASS] WebSocket connection and bidirectional commands verified.');

  await server.stop();
  console.log('[PASS] Server shut down cleanly.');
  console.log('\nAll DashboardServer tests passed successfully!');
  process.exit(0);
}).catch((err) => {
  console.error('[FAIL] DashboardServer test failed:', err);
  process.exit(1);
});
