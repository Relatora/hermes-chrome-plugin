# Responsible Outreach Policy

Hermes Job-Search Companion runs outreach in **batches of 10** with a human in the
approval loop. This doc records the policy so a reviewer can see the reasoning.

## Constants

| Setting | Value | Purpose |
|---|---|---|
| `MAX_BATCH_SIZE` | 10 | Cap on people touched per run. |
| `REQUEST_DELAY_MS` | 4000 | Pause between connection requests. |
| `MESSAGE_DELAY_MS` | 6000 | Pause between DMs. |
| `REAL_LINKEDIN_ENABLED` | false | Real account flow off by default. |

## Rules

1. Every batch is approved before it runs (`onBatch` callback).
2. Actions are rate-limited to reduce account-limit risk.
3. The real LinkedIn flow is disabled by default; the demo uses a mock backend.

## Reach goal

"1000 connections" is treated as many small, approved batches over time - never an
unattended bulk blast.

## Anti-patterns (do NOT do)

- No unattended bulk sends.
- No impersonation of the user's profile.
- No sending to people outside the approved target list.
