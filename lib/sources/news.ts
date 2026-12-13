import { cached } from "@/lib/cache";
import { DATA_TTL_MS, USE_LIVE_DATA } from "@/lib/config";
import type { NewsSnapshot } from "@/lib/types";
import newsFixture from "@/fixtures/news.json";

const FEEDS: { category: string; url: string; source: string }[] = [
  { category: "us", url: "https://rss.nytimes.com/services/xml/rss/nyt/US.xml", source: "NYT" },
  { category: "global", url: "https://feeds.bbci.co.uk/news/rss.xml", source: "BBC" },
];

function parseXml(text: string): { title: string; url: string }[] {
  const items: { title: string; url: string }[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(text)) !== null) {
    const body = match[1];
    const title = body.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i)?.[1]?.trim() ?? "";
    const link = body.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i)?.[1]?.trim() ?? "";
    if (title && link) {
      items.push({ title, url: link });
    }
  }
  return items;
}

export async function getNewsSnapshot(): Promise<NewsSnapshot> {
  return cached("news", DATA_TTL_MS, async () => {
    if (!USE_LIVE_DATA) {
      return newsFixture as NewsSnapshot;
    }

    const allArticles: NewsSnapshot["articles"] = [];

    for (const feed of FEEDS) {
      try {
        const res = await fetch(feed.url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`${feed.url} returned ${res.status}`);
        const text = await res.text();
        const items = parseXml(text).slice(0, 6);
        for (const item of items) {
          allArticles.push({
            title: item.title,
            source: feed.source,
            url: item.url,
            publishedAt: new Date().toISOString(),
            category: feed.category,
          });
        }
      } catch (error) {
        console.warn(`News feed failed: ${feed.url}`, error);
      }
    }

    if (allArticles.length === 0) {
      return newsFixture as NewsSnapshot;
    }

    return { articles: allArticles, retrievedAt: new Date().toISOString() };
  });
}