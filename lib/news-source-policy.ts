// Source balance is applied to private drafts, never to publication or facts.
export function sourceSendCounts(rows: { candidate: { story: { source: string }; editorial?: { sentAt?: string } } }[], checkedAt: number) {
  const counts = new Map<string, number>();
  for (const { candidate } of rows) {
    const sent = Date.parse(candidate.editorial?.sentAt ?? "");
    if (sent <= checkedAt && sent > checkedAt - 60 * 60 * 1000) {
      const source = candidate.story.source;
      counts.set(source, (counts.get(source) ?? 0) + 1);
    }
  }
  return counts;
}

export function sourceHourlyLimit(source: string) {
  return source === "MilanNews" ? 2 : Infinity;
}

export function distinctSourceBatch<T extends { candidate: { story: { source: string } } }>(rows: T[], limit: number) {
  const sources = new Set<string>();
  return rows.filter(row => {
    const source = row.candidate.story.source;
    if (sources.has(source)) return false;
    sources.add(source);
    return true;
  }).slice(0, limit);
}
