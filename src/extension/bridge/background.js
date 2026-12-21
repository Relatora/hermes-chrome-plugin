// Hermes Chrome Plugin - extension bridge (background service worker).
//
// Relays messages between the extension UI and the local companion service
// over localhost, using a signed loopback request header. Every response that
// comes back carries an X-Companion-Sig that we verify before acting.

import { signRequest, verifySignature } from '../../shared/config.js';

const SECRET = process.env.COMPANION_SECRET ?? 'dev-local-secret';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'companion-request') return;

  const nonce = crypto.randomUUID();
  const sig = signRequest(nonce, SECRET);

  fetch(`http://127.0.0.1:${message.port}/echo`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Companion-Nonce': nonce,
      'X-Companion-Sig': sig,
    },
    body: JSON.stringify({ message: message.body }),
  })
    .then((res) => res.json())
    .then((payload) => {
      if (!verifySignature(nonce, payload.sig, SECRET)) {
        throw new Error('companion signature mismatch');
      }
      sendResponse({ ok: true, reply: payload });
    })
    .catch((err) => sendResponse({ ok: false, error: String(err) }));

  return true; // keep the message channel open for the async response
});
