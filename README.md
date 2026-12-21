# Hermes Chrome Plugin

> A Chrome extension that lets [Hermes](https://hermes-agent.nousresearch.com) inspect and act on
> any webpage - built as a clean, open-portfolio project.

Hermes Chrome Plugin is a generic **page companion** extension. It drives elements on *any* website
(click, type, fill, scroll, read DOM) through a secure local bridge to a Hermes companion service.

A bundled demo app shows a concrete workflow on top of the same core: read a target page, score it
against a profile, batch actions in groups of ten, and draft short notes. The demo targets one site
for now; the core is written so the same flow can target any site later.

> The demo builds against a mock backend. The real account flow is documented in
> [`docs/REAL-AccountFlow.md`](docs/REAL-AccountFlow.md) and wired in behind a flag - it is **not**
> run unattended against a live account by default.

---

## Why this exists

- A reusable, well-documented browser companion that any agent can drive.
- A responsible workflow: **batches of 10**, human-in-the-loop approval, rate limits.
- Clear separation between the generic element-control core and the bundled demo app.

## Architecture

```
                 +-----------+            localhost:63334 (signed header)      +------------------+
        UI  -->  | Extension  |  ---- HTTP/WebSocket ---- companion bridge --> | Companion service |
        (popup)  | background |  <---- responses ---- companion bridge ----  | (background page)  |
                 +-----------+                                                +------------------+
                                                                                       |
                                                                                       | native messaging / local HTTP
                                                                                       v
                                                                                   +-------------+
                                                                                   | Hermes bridge |
                                                                                   +-------------+
```

1. **Extension UI** (`src/extension/ui`) - the popup + page controls.
2. **Extension bridge** (`src/extension/bridge`) - a Chrome background page that relays messages to the
   companion service over `localhost` with a signed request header (Google's companion protocol).
3. **Companion service** (`src/companion`) - the local server that owns desktop/browser access and fans
   commands out to the agent.
4. **Hermes bridge** (`src/hermes`) - talks to the companion service; sends the actual agent commands.
5. **Demo app** (`src/demo`) - scoring + batched action, built on the core.

## Security

- All cross-process traffic is over `localhost`.
- Every request carries a signed `X-Companion-Nonce` header (`HmacSHA256(secret, nonce)`).
- The extension verifies the companion's `X-Companion-Sig` before acting.

## Quick start

```bash
npm install
npm run build        # bundles the extension to out/dist
npm test             # unit tests (mock backend, matching, batch logic)
```

Load `out/dist` as an unpacked extension in `chrome://extensions`.

## Responsible use

- Actions run in **batches of 10** with an explicit approve step.
- Default `MAX_BATCH_SIZE` and `REQUEST_DELAY_MS` are rate-limited.
- The real account flow is disabled by default; enable only with intent.

See [`docs/RESPECTFUL.md`](docs/RESPECTFUL.md) for the policy.
