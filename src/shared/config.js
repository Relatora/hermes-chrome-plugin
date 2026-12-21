/**
 * Shared config for the Hermes Chrome Plugin demo app.
 *
 * The extension talks to a local companion service over localhost with a signed
 * loopback request header. All rate-limit and approval constants live here so the
 * demo stays responsible and auditable.
 */

export const PORT = Number(process.env.COMPANION_PORT ?? 63334);

export const CONFIG = {
  // Outreach policy - batches of 10, human-in-the-loop.
  MAX_BATCH_SIZE: 10,
  // Seconds between connection-request actions.
  REQUEST_DELAY_MS: 4000,
  // Seconds between message sends.
  MESSAGE_DELAY_MS: 6000,
  // The real account flow is disabled by default.
  REAL_ACCOUNT_ENABLED: false,
  // Where the profile's resume(s) live. Override with RESUME_DIR.
  RESUME_DIR: process.env.RESUME_DIR ?? '.resumes',
};

/** Sign a request nonce so the companion can verify the extension is the caller. */
export function signRequest(nonce, secret) {
  return crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${secret}:${nonce}`),
  ).then(buf => Buffer.from(buf).toString('hex'));
}

/** Verify a companion signature against the shared secret. */
export function verifySignature(nonce, sigHex, secret) {
  const expected = signRequest(nonce, secret);
  return expected === sigHex;
}
