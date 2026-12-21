# Real LinkedIn flow (next step)

The demo currently runs against a mock backend. Driving a real `linkedin.com`
account is browser automation and is subject to LinkedIn's ToS and rate limits.
This doc explains the next step; it is intentionally not run by default.

## Risks

- Bulk connection + messaging can trigger account limitation.
- LinkedIn may require CAPTCHA / consent walls on profile pages.

## Suggested next step

1. Add a `real/` module that reuses `match.js` and `outreach.js`.
2. Gate it behind `REAL_LINKEDIN_ENABLED` and a per-run approval.
3. Reuse the same batch/delay policy from `docs/RESPECTFUL.md`.
