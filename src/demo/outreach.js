import { CONFIG } from '../shared/config.js';

/**
 * Batched action orchestrator.
 *
 * Rules (kept small on purpose):
 *  - Actions happen in MAX_BATCH_SIZE people per run.
 *  - Every action pauses for REQUEST_DELAY_MS / MESSAGE_DELAY_MS.
 *  - A human must approve each batch before it executes.
 */

export class OutreachBatcher {
  constructor({
    targetProfiles = [],
    resumeText = '',
    onBatch = () => {},
  } = {}) {
    this.targetProfiles = targetProfiles;
    this.resumeText = resumeText;
    this.onBatch = onBatch;
    this.sent = [];
  }

  // Split the full target list into MAX_BATCH_SIZE-sized chunks.
  batches() {
    const size = CONFIG.MAX_BATCH_SIZE;
    const groups = [];
    for (let i = 0; i < this.targetProfiles.length; i += size) {
      groups.push(this.targetProfiles.slice(i, i + size));
    }
    return groups;
  }

  async runBatch(profiles, { action = 'connect' } = {}) {
    if (profiles.length > CONFIG.MAX_BATCH_SIZE) {
      throw new Error(`batch too large (${profiles.length}); cap is ${CONFIG.MAX_BATCH_SIZE}`);
    }
    for (const profile of profiles) {
      if (action === 'message') {
        await this.delay(CONFIG.MESSAGE_DELAY_MS);
        this.sent.push({ profile, action: 'message', ts: Date.now() });
      } else {
        await this.delay(CONFIG.REQUEST_DELAY_MS);
        this.sent.push({ profile, action: 'connect', ts: Date.now() });
      }
    }
    await this.onBatch(this.sent);
    return this.sent;
  }

  delay(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }
}
