import {
  collection,
  getDocs,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import { firebaseDb } from "./firebase";

export type NewsItem = {
  title: string;
  link: string;
  image: string | null;
  source: string;
  publishedAt: Date;
};

const COLLECTION = "news_radar";

export async function getNewsRadar(): Promise<NewsItem[]> {
  try {
    const q = query(
      collection(firebaseDb, COLLECTION),
      orderBy("publishedAt", "desc"),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        title: data.title ?? "",
        link: data.link ?? "",
        image: data.image ?? null,
        source: data.source ?? "",
        publishedAt: data.publishedAt?.toDate?.() ?? new Date(),
      };
    });
  } catch (err) {
    console.error("NewsRadar read error:", err);
    return [];
  }
}
