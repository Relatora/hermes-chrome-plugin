import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/companion/server.js';

test('companion /health reports status', async () => {
  const server = createServer();
  try {
    const res = await fetch(`http://127.0.0.1:${process.env.COMPANION_PORT ?? 63334}/health`, {
      method: 'POST',
    });
    const j = await res.json();
    assert.equal(res.status, 200);
    assert.equal(j.status, 'ok');
    assert.deepEqual(['click', 'type', 'scroll', 'press', 'focus'].filter((a) => j.actions.includes(a)),
      ['click', 'type', 'scroll', 'press', 'focus']);
  } finally {
    server.close();
  }
});

test('companion /act executes a click action', async () => {
  const server = createServer();
  try {
    const res = await fetch(`http://127.0.0.1:${process.env.COMPANION_PORT ?? 63334}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'click', target: 'hello' }),
    });
    const j = await res.json();
    assert.equal(res.status, 200);
    assert.equal(j.status, 'ok');
    assert.equal(j.executed, 'click');
    assert.equal(j.target, 'hello');
  } finally {
    server.close();
  }
});

test('unknown action is rejected', async () => {
  const server = createServer();
  try {
    const res = await fetch(`http://127.0.0.1:${process.env.COMPANION_PORT ?? 63334}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'teleport', target: 'x' }),
    });
    const j = await res.json();
    assert.equal(res.status, 400);
    assert.match(j.error, /unknown action/);
  } finally {
    server.close();
  }
});
