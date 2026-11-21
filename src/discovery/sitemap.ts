import { parseUrlList, type DiscoveredUrl } from './url-list.js';

export async function discoverFromSitemaps(sitemaps: string[], origin: string, maxPages: number): Promise<DiscoveredUrl[]> {
  const urls = new Map<string, DiscoveredUrl>();
  const pending = [...sitemaps];
  const visited = new Set<string>();
  while (pending.length && urls.size < maxPages) {
    const sitemap = pending.shift()!;
    if (visited.has(sitemap)) continue;
    visited.add(sitemap);
    const response = await fetch(sitemap, { redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`Sitemap request failed (${response.status}): ${sitemap}`);
    const body = await response.text();
    const locations = [...body.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1]!.trim());
    if (/<sitemapindex\b/i.test(body)) {
      pending.push(...locations.filter((url) => new URL(url).origin === new URL(origin).origin));
      continue;
    }
    for (const item of parseUrlList(locations.join('\n'), origin, maxPages - urls.size)) {
      const existing = urls.get(item.url);
      if (existing) existing.sources.push('sitemap');
      else urls.set(item.url, { ...item, sources: ['sitemap'] });
    }
  }
  return [...urls.values()];
}
