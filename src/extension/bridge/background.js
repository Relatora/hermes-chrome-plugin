// Extension bridge (background service worker). Signed relay to the companion
// service over localhost, plus the UI dispatcher for the popup.
//
// Flow: popup -> bridge -> companion (localhost, signed) -> [Hermes if linked]
//         -> injected content script -> live page DOM.

import { signRequest, verifySignature } from '../../shared/config.js';

const SECRET = process.env.COMPANION_SECRET ?? 'dev-local-secret';
const BASE = `http://127.0.0.1:${process.env.COMPANION_PORT ?? 63334}`;

function relay(payload) {
  const nonce = crypto.randomUUID();
  const sig = signRequest(nonce, SECRET);
  return fetch(`${BASE}/relay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Companion-Nonce': nonce,
      'X-Companion-Sig': sig,
    },
    body: JSON.stringify(payload),
  });
}

async function injectContent() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return { ok: false, error: 'no active tab' };
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js'],
  });
  return { ok: true, tabId: tab.id };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'companion-request') return;
  relay(message)
    .then((res) => res.json())
    .then((payload) => {
      if (!verifySignature(message.nonce, payload.sig, SECRET)) {
        sendResponse({ ok: false, error: 'signature mismatch' });
        return;
      }
      sendResponse({ ok: true, reply: payload });
    })
    .catch((err) => sendResponse({ ok: false, error: String(err) }));
  return true;
});

// UI commands from the popup.
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'ui-request') return;

  if (message.action === 'health') {
    return sendResponse({ status: 'ok', hermes: message.hermes || 'none' });
  }

  if (message.action === 'elements') {
    injectContent()
      .then((inj) =>
        relay({ action: 'elements' })
          .then((r) => r.json())
          .then((p) => ({ injected: inj.ok ? inj.tabId : null, elements: p.elements ?? [] }))
          .catch((e) => ({ injected: null, error: String(e) })),
      )
      .then(sendResponse);
    return true;
  }

  if (ACTIONS.includes(message.action)) {
    injectContent()
      .then((inj) =>
        relay({ action: message.action, target: message.target, value: message.value })
          .then((r) => r.json())
          .then((p) => ({ injected: inj.ok ? inj.tabId : null, result: p }))
          .catch((e) => ({ injected: null, error: String(e) })),
      )
      .then(sendResponse);
    return true;
  }

  sendResponse({ ok: false, error: 'unknown action' });
});

const ACTIONS = ['click', 'type', 'scroll', 'press', 'focus'];
