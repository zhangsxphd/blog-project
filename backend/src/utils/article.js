const SUMMARY_MAX_LENGTH = 140;

export function createArticleSummary(summary, content) {
  const source = summary?.trim() || content.trim().replace(/\s+/g, ' ');

  return source.slice(0, SUMMARY_MAX_LENGTH);
}
