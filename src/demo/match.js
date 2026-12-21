/**
 * Resume-to-profile matching.
 *
 * Extracts keywords from a profile description and a resume, scores overlap,
 * and returns a ranked list of the best matches. Kept deliberately simple so it
 * is easy to audit in a code review.
 */

export function extractKeywords(text) {
  return text
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length >= 3);
}

export function scoreMatch(resume, posting) {
  const resumeKeys = new Set(extractKeywords(resume));
  const postingKeys = extractKeywords(posting);
  let hits = 0;
  for (const key of postingKeys) {
    if (resumeKeys.has(key)) hits += 1;
  }
  return {
    score: hits / Math.max(1, postingKeys.length),
    hits,
    checked: postingKeys,
  };
}

/** Rank postings against a single resume; return best `topN`. */
export function rankPostings(resume, postings, topN = 5) {
  return postings
    .map((p) => ({ posting: p.posting, match: scoreMatch(resume, p.posting) }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, topN);
}
