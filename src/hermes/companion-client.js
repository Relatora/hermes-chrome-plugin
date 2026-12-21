import { PORT, signRequest, verifySignature } from '../shared/config.js';

/**
 * Companion HTTP client used by the extension bridge.
 * Every request carries a signed X-Companion-Nonce header; responses carry a
 * matching X-Companion-Sig that the bridge verifies before acting.
 */

export class CompanionClient {
  constructor(base = `http://127.0.0.1:${PORT}`) {
    this.base = base;
    this.secret = process.env.COMPANION_SECRET ?? 'dev-local-secret';
  }

  async request(path, body) {
    const nonce = crypto.randomUUID();
    const sig = await signRequest(nonce, this.secret);
    const res = await fetch(`${this.base}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Companion-Nonce': nonce,
        'X-Companion-Sig': sig,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) throw new Error(`companion ${res.status}: ${await res.text()}`);
    const json = await res.json();
    if (!verifySignature(nonce, json.sig, this.secret)) {
      throw new Error('companion signature mismatch');
    }
    return json;
  }
}
