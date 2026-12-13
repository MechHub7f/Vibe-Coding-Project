import { cached } from "@/lib/cache";
import { DATA_TTL_MS, USE_LIVE_DATA } from "@/lib/config";
import type { NewsSnapshot } from "@/lib/types";
import newsFixture from "@/fixtures/news.json";

const FEEDS: { category: string; url: string }[] = [
  { category: "nh", url: "https://www.nhpr.org/feed" },
  { category: "us", url: "https://feeds.npr.org/1001/feed.json" },
  { category: "global", url: "https://feeds.bbci.co.uk/news/rss.xml" },
];

function parseXml(text: string, category: string, sourceLabel: string): { title: string; url: string }[] {
  const items: { title: string; url: string }[] = [];
  // Simple regex-based RSS parser — works for the feeds we target.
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

async function fetchFeed(category: string, feedUrl: string): Promise<{ title: string; url: string }[]> {
  const res = await fetch(feedUrl, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${feedUrl} returned ${res.status}`);

  const text = await res.text();
  const sourceLabel = feedUrl.includes("nhpr") ? "NHPR" : feedUrl.includes("npr") ? "NPR" : "BBC";

  // NPR uses JSON feed, others RSS
  if (feedUrl.includes("feed.json")) {
    try {
      const json = JSON.parse(text);
      return (json.items ?? []).slice(0, 8).map((item: { title?: string; url?: string }) => ({
        title: item.title ?? "",
        url: item.url ?? "",
      }));
    } catch { return []; }
  }

  return parseXml(text, category, sourceLabel).slice(0, 8);
}

export async function getNewsSnapshot(): Promise<NewsSnapshot> {
  return cached("news", DATA_TTL_MS, async () => {
    if (!USE_LIVE_DATA) {
      return newsFixture as NewsSnapshot;
    }

    const allArticles: NewsSnapshot["articles"] = [];

    for (const feed of FEEDS) {
      try {
        const items = await fetchFeed(feed.category, feed.url);
        for (const item of items) {
          allArticles.push({
            title: item.title,
            source: feed.url.includes("nhpr") ? "NHPR" : feed.url.includes("npr") ? "NPR" : "BBC",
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