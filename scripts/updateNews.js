import RSSParser from "rss-parser";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ── Firebase Admin init ──
// Uses GOOGLE_APPLICATION_CREDENTIALS env var or a service account JSON
// Run: export GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"
initializeApp();
const db = getFirestore();

const COLLECTION = "news_radar";
const MAX_ITEMS = 10;

const feeds = [
  { name: "Skift", url: "https://skift.com/feed/" },
  { name: "Travelife", url: "https://travelifestaybetter.com/feed/" },
  { name: "Embratur", url: "https://embratur.com.br/feed/" },
];

async function fetchAllFeeds() {
  const parser = new RSSParser();
  const allItems = [];

  const results = await Promise.allSettled(
    feeds.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return (parsed.items || []).map((item) => ({
        title: item.title || "",
        link: item.link || "",
        image: item.enclosure?.url || item["media:content"]?.$.url || null,
        publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
        source: feed.name,
      }));
    })
  );

  for (const result of results) {
    if (result.status === "fulfilled") {
      allItems.push(...result.value);
    } else {
      console.warn("⚠ Feed failed:", result.reason?.message || result.reason);
    }
  }

  // Deduplicate by link
  const seen = new Set();
  const unique = allItems.filter((item) => {
    if (!item.link || seen.has(item.link)) return false;
    seen.add(item.link);
    return true;
  });

  // Sort desc, limit
  unique.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return unique.slice(0, MAX_ITEMS);
}

async function clearCollection() {
  const snap = await db.collection(COLLECTION).get();
  const batch = db.batch();
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  console.log(`🗑  Deleted ${snap.size} old docs`);
}

async function saveItems(items) {
  const batch = db.batch();
  items.forEach((item, i) => {
    const ref = db.collection(COLLECTION).doc(`news_${i}`);
    batch.set(ref, {
      title: item.title,
      link: item.link,
      image: item.image,
      source: item.source,
      publishedAt: item.publishedAt,
      createdAt: FieldValue.serverTimestamp(),
    });
  });
  await batch.commit();
  console.log(`✅ Saved ${items.length} news items`);
}

async function main() {
  console.log("📡 Fetching RSS feeds...");
  const items = await fetchAllFeeds();

  if (items.length === 0) {
    console.log("❌ No items fetched. Aborting.");
    process.exit(1);
  }

  console.log(`📰 Found ${items.length} items. Updating Firestore...`);
  await clearCollection();
  await saveItems(items);
  console.log("🎉 Done!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
