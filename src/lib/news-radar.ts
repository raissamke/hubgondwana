import {
  collection,
  getDocs,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";

export type NewsItem = {
  title: string;
  link: string;
  source: string;
  publishedAt: Date;
};

const COLLECTION = "news_radar";
const META_DOC = "__meta__";
const CACHE_HOURS = 24;
const MAX_ITEMS = 10;

const feeds = [
  { name: "Embratur", url: "https://embratur.com.br/feed/" },
  { name: "Skift", url: "https://skift.com/feed/" },
  { name: "Travelife", url: "https://travelifestaybetter.com/feed/" },
];

const PROXY = "https://api.allorigins.win/raw?url=";

function parseRSSItems(xml: string, source: string): NewsItem[] {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xml, "text/xml");
  const items = xmlDoc.querySelectorAll("item");
  const results: NewsItem[] = [];

  items.forEach((item) => {
    const title = item.querySelector("title")?.textContent?.trim() ?? "";
    const link = item.querySelector("link")?.textContent?.trim() ?? "";
    const pubDate = item.querySelector("pubDate")?.textContent?.trim() ?? "";

    if (title && link) {
      results.push({
        title,
        link,
        source,
        publishedAt: pubDate ? new Date(pubDate) : new Date(),
      });
    }
  });

  return results;
}

async function fetchAllFeeds(): Promise<NewsItem[]> {
  const allItems: NewsItem[] = [];

  const results = await Promise.allSettled(
    feeds.map(async (feed) => {
      const res = await fetch(PROXY + encodeURIComponent(feed.url));
      if (!res.ok) throw new Error(`Feed ${feed.name} failed`);
      const xml = await res.text();
      return parseRSSItems(xml, feed.name);
    })
  );

  for (const result of results) {
    if (result.status === "fulfilled") {
      allItems.push(...result.value);
    } else {
      console.warn("Feed fetch failed:", result.reason);
    }
  }

  // Deduplicate by link
  const seen = new Set<string>();
  const unique = allItems.filter((item) => {
    if (seen.has(item.link)) return false;
    seen.add(item.link);
    return true;
  });

  // Sort by date desc, limit
  unique.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return unique.slice(0, MAX_ITEMS);
}

async function saveToFirestore(items: NewsItem[]): Promise<void> {
  const col = collection(firebaseDb, COLLECTION);

  // Delete old docs (except meta)
  const existing = await getDocs(col);
  const deletions = existing.docs
    .filter((d) => d.id !== META_DOC)
    .map((d) => deleteDoc(d.ref));
  await Promise.all(deletions);

  // Write new items
  const writes = items.map((item, i) =>
    setDoc(doc(firebaseDb, COLLECTION, `news_${i}`), {
      title: item.title,
      link: item.link,
      source: item.source,
      publishedAt: Timestamp.fromDate(item.publishedAt),
    })
  );

  // Update meta timestamp
  writes.push(
    setDoc(doc(firebaseDb, COLLECTION, META_DOC), {
      lastUpdated: Timestamp.now(),
    })
  );

  await Promise.all(writes);
}

async function isCacheStale(): Promise<boolean> {
  try {
    const metaSnap = await getDoc(doc(firebaseDb, COLLECTION, META_DOC));
    if (!metaSnap.exists()) return true;
    const lastUpdated = metaSnap.data()?.lastUpdated?.toDate?.();
    if (!lastUpdated) return true;
    const hoursAgo = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60);
    return hoursAgo >= CACHE_HOURS;
  } catch {
    return true;
  }
}

async function readFromFirestore(): Promise<NewsItem[]> {
  const snap = await getDocs(collection(firebaseDb, COLLECTION));
  const items: NewsItem[] = [];

  snap.docs.forEach((d) => {
    if (d.id === META_DOC) return;
    const data = d.data();
    items.push({
      title: data.title,
      link: data.link,
      source: data.source,
      publishedAt: data.publishedAt?.toDate?.() ?? new Date(),
    });
  });

  items.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return items;
}

export async function getNewsRadar(): Promise<NewsItem[]> {
  try {
    const stale = await isCacheStale();

    if (stale) {
      const fresh = await fetchAllFeeds();
      if (fresh.length > 0) {
        await saveToFirestore(fresh);
        return fresh;
      }
    }

    return await readFromFirestore();
  } catch (err) {
    console.error("NewsRadar error:", err);
    // Fallback: try reading cached data
    try {
      return await readFromFirestore();
    } catch {
      return [];
    }
  }
}
