import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreMatch, rankPostings } from '../src/demo/match.js';
import { OutreachBatcher } from '../src/demo/outreach.js';

test('scoreMatch counts keyword hits', () => {
  // All posting keywords present -> full overlap.
  const match = scoreMatch(
    'Senior React engineer Node TypeScript',
    'Senior React engineer Node TypeScript',
  );
  assert.equal(match.hits, 5);
  assert.equal(match.score, 1);
});

test('scoreMatch partial overlap', () => {
  const match = scoreMatch(
    'Senior React engineer Node TypeScript',
    'Senior React engineer Node TypeScript backend',
  );
  // 5 hits / 6 posting keywords.
  assert.equal(match.hits, 5);
  assert.ok(match.score < 1);
});

test('rankPostings returns best matches, capped', () => {
  const postings = [
    { posting: 'React frontend role' },
    { posting: 'Python data scientist' },
    { posting: 'Node backend engineer' },
  ];
  const ranked = rankPostings('React Node engineer', postings, 2);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].posting, 'Node backend engineer');
});

test('OutreachBatcher splits into MAX_BATCH_SIZE groups', () => {
  const batches = new OutreachBatcher({
    targetProfiles: Array.from({ length: 23 }, (_, i) => i),
  }).batches();
  assert.equal(batches.length, 3); // 10, 10, 3
  assert.equal(batches[0].length, 10);
});

test('OutreachBatcher rejects oversized manual batches', async () => {
  const batcher = new OutreachBatcher({
    targetProfiles: Array.from({ length: 11 }),
  });
  await assert.rejects(() => batcher.runBatch(Array.from({ length: 11 })), /too large/);
});
// e2e scoring snapshot
