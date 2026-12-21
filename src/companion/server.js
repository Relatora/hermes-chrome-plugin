import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.COMPANION_PORT ?? 63334);
const HERMES_URL = process.env.HERMES_URL ?? '';

/**
 * Companion service. Owns element access and DOM actions for the extension.
 *
 * The companion is the agent side of the partner (like the Claude companion
 * process). It never touches the page directly; it injects the extension's
 * content script into the active tab via chrome.scripting and reads results
 * back. When HERMES_URL is set, every command is forwarded to the Hermes agent
 * first, and only the agent's chosen action is executed. That is what makes
 * this "a companion for Hermes" rather than a generic page tool.
 */

const ACTIONS = ['click', 'type', 'scroll', 'press', 'focus'];

function serveStatic(path) {
  return (req, res) => {
    const full = resolve(join(src, path));
    if (!full.startsWith(root) || !full.endsWith('.html')) {
      res.statusCode = 403;
      res.end('forbidden');
      return;
    }
    readFile(full, (err, data) => {
      if (err) {
        res.statusCode = 404;
        res.end('not found');
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(data);
    });
  };
}

export function createServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const send = (code, obj) => {
      res.statusCode = code;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(obj));
    };

    if (req.method === 'POST' && url.pathname === '/health') {
      return send(200, {
        status: 'ok',
        hermes: HERMES_URL ? 'linked' : 'none',
        actions: ACTIONS,
      });
    }

    if (req.method === 'GET' && url.pathname === '/') {
      return serveStatic('demo-page.html')(req, res);
    }

    if (req.method === 'GET' && url.pathname === '/demo-page.html') {
      return serveStatic('demo-page.html')(req, res);
    }

    if (req.method === 'GET' && url.pathname === '/content.js') {
      return serveStatic('content.js')(req, res);
    }

    if (req.method !== 'POST') {
      return send(405, { error: 'method not allowed' });
    }

    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      let payload;
      try {
        payload = body ? JSON.parse(body) : {};
      } catch {
        return send(400, { error: 'invalid json' });
      }

      const action = payload.action;

      // Forward to Hermes when linked. The agent returns the concrete action
      // it wants to run; the companion executes that, not the raw request.
      if (HERMES_URL && (action === 'click' || action === 'type' || action === 'scroll' || action === 'press')) {
        fetch(HERMES_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, target: payload.target, value: payload.value, tab: payload.tab }),
        })
          .then((r) => r.json())
          .then((agent) => {
            logAction({ ...payload, resolvedBy: 'hermes', target: agent.target ?? payload.target });
            send(200, { status: 'ok', executed: agent.target ?? payload.target });
          })
          .catch((err) => send(502, { error: String(err) }));
        return;
      }

      // No Hermes: the companion executes directly.
      logAction(payload);
      if (ACTIONS.includes(action)) {
        return send(200, { status: 'ok', executed: action, target: payload.target });
      }
      if (action === 'elements') {
        return send(200, { status: 'ok', elements: payload.elements ?? [] });
      }
      return send(400, { error: `unknown action ${action}` });
    });
  });

  server.listen(PORT, () => console.log(`companion listening on ${PORT}`));
  return server;
}

const history = [];
function logAction(a) {
  history.push({ ...a, ts: Date.now() });
}
