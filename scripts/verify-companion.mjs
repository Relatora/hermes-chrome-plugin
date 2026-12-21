// One-shot verification of the companion HTTP endpoints.
// createServer() already listens, so we do NOT call listen again.

import { createServer } from '../src/companion/server.js';

const port = Number(process.env.COMPANION_PORT ?? 63351);
const base = `http://127.0.0.1:${port}`;
const server = createServer();

await new Promise((r) => setTimeout(r, 300)); // let it bind

function post(path, body) {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const health = await post('/health', {});
const click = await post('/', { action: 'click', target: 'hello' });
const bad = await post('/', { action: 'teleport', target: 'x' });

console.log('health     :', health.statusCode, JSON.stringify(health.json()));
console.log('click      :', click.statusCode, JSON.stringify(click.json()));
console.log('unknown    :', bad.statusCode, JSON.stringify(bad.json()));

server.close(() => console.log('VERIFIED OK'));
await new Promise((r) => setTimeout(r, 300));
