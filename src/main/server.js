const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

class DashboardServer {
  constructor(options = {}) {
    this.port = options.port ?? 4848;
    this.host = options.host || '127.0.0.1';
    this.publicDir = path.join(__dirname, '../server/public');
    this.httpServer = null;
    this.wss = null;
    this.commandHandler = null;

    this.state = {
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
  }

  onCommand(handler) {
    this.commandHandler = handler;
  }

  updateState(patch) {
    this.state = { ...this.state, ...patch };
    this.broadcast('state:update', this.state);
  }

  broadcastInputFrame(inputState) {
    if (!this.wss || this.wss.clients.size === 0) return;
    this.broadcast('input:frame', inputState);
  }

  broadcast(type, data) {
    if (!this.wss) return;
    const msg = JSON.stringify({ type, data });
    for (const client of this.wss.clients) {
      if (client.readyState === 1 /* OPEN */) {
        client.send(msg);
      }
    }
  }

  start() {
    return new Promise((resolve, reject) => {
      this.httpServer = http.createServer((req, res) => {
        let reqUrl;
        try {
          reqUrl = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        } catch (_err) {
          res.writeHead(400, { 'Content-Type': 'text/plain' });
          res.end('400 Bad Request');
          return;
        }
        if (reqUrl === '/' || reqUrl === '') reqUrl = '/index.html';
        if (reqUrl === '/overlay') reqUrl = '/overlay.html';

        const resolveInside = (root, relativePath) => {
          const resolvedRoot = path.resolve(root);
          const resolvedFile = path.resolve(resolvedRoot, relativePath.replace(/^[/\\]+/, ''));
          const relative = path.relative(resolvedRoot, resolvedFile);
          if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
            return null;
          }
          return resolvedFile;
        };

        let filePath;

        // Serve common shared files (like controller-view.js) if requested
        if (reqUrl.startsWith('/shared/')) {
          const sharedFile = reqUrl.replace('/shared/', '');
          filePath = resolveInside(path.join(__dirname, '../renderer/js'), sharedFile);
        } else {
          filePath = resolveInside(this.publicDir, reqUrl);
        }

        if (!filePath) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('404 Not Found');
          return;
        }

        const ext = path.extname(filePath).toLowerCase();
        const mimeTypes = {
          '.html': 'text/html; charset=UTF-8',
          '.css': 'text/css; charset=UTF-8',
          '.js': 'application/javascript; charset=UTF-8',
          '.json': 'application/json; charset=UTF-8',
          '.png': 'image/png',
          '.svg': 'image/svg+xml'
        };

        const contentType = mimeTypes[ext] || 'application/octet-stream';

        fs.readFile(filePath, (err, content) => {
          if (err) {
            if (err.code === 'ENOENT') {
              res.writeHead(404, { 'Content-Type': 'text/plain' });
              res.end('404 Not Found');
            } else {
              res.writeHead(500, { 'Content-Type': 'text/plain' });
              res.end(`500 Server Error: ${err.message}`);
            }
          } else {
            res.writeHead(200, {
              'Content-Type': contentType,
              'Cache-Control': 'no-cache'
            });
            res.end(content);
          }
        });
      });

      this.httpServer.on('error', (err) => {
        console.error('[DashboardServer] HTTP server error:', err.message);
        reject(err);
      });

      this.wss = new WebSocketServer({ server: this.httpServer });

      this.wss.on('connection', (ws) => {
        // Send initial full state on connection
        ws.send(JSON.stringify({ type: 'state:init', data: this.state }));

        ws.on('message', (message) => {
          try {
            const parsed = JSON.parse(message);
            if (parsed.type === 'input:frame') {
              this.broadcastInputFrame(parsed.data);
            } else if (parsed.command) {
              if (this.commandHandler) {
                this.commandHandler(parsed.command, parsed.value);
              }
            }
          } catch (err) {
            console.warn('[DashboardServer] Invalid message received from client:', err.message);
          }
        });
      });

      this.httpServer.listen(this.port, this.host, () => {
        console.log(`[DashboardServer] Web control dashboard running at http://${this.host}:${this.port}`);
        resolve(`http://localhost:${this.port}`);
      });
    });
  }

  stop() {
    return new Promise((resolve) => {
      if (this.wss) {
        this.wss.close();
      }
      if (this.httpServer) {
        this.httpServer.close(() => resolve());
      } else {
        resolve();
      }
    });
  }
}

module.exports = DashboardServer;
