import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import RSSParser from "npm:rss-parser@3.13.0";

// Radar do Turismo: busca notícias em 3 feeds RSS e grava no Firestore
// (coleção "news_radar"), a mesma coleção que o Hub já lê hoje. Antes isso
// rodava num GitHub Actions de outra conta; agora roda por aqui, disparado
// por um cron do próprio Supabase (pg_cron + pg_net), então dá pra ver,
// testar e mexer nisso sem depender do login de mais ninguém.

const COLLECTION = "news_radar";
const MAX_ITEMS = 10;

const FEEDS = [
  { name: "Skift", url: "https://skift.com/feed/" },
  { name: "Travelife", url: "https://travelifestaybetter.com/feed/" },
  { name: "Embratur", url: "https://embratur.com.br/feed/" },
];

type NewsItem = {
  title: string;
  link: string;
  image: string | null;
  source: string;
  publishedAt: Date;
};

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

// ── Utilzinhos de base64url (usados no JWT) ──
function base64url(input: ArrayBuffer | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

// ── Troca a chave da conta de serviço do Firebase por um access_token do
// Google (fluxo padrão de OAuth2 "JWT bearer" pra contas de serviço) ──
async function getGoogleAccessToken(serviceAccount: ServiceAccount): Promise<string> {
  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(unsigned),
  );
  const jwt = `${unsigned}.${base64url(signature)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!res.ok) {
    throw new Error(`Falha ao autenticar com o Google: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

// ── Busca e normaliza os feeds RSS ──
async function fetchAllFeeds(): Promise<NewsItem[]> {
  const parser = new RSSParser();
  const allItems: NewsItem[] = [];

  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return (parsed.items || []).map((item) => {
        const media = (item as Record<string, unknown>)["media:content"] as
          | { $?: { url?: string } }
          | undefined;
        return {
          title: item.title || "",
          link: item.link || "",
          image: item.enclosure?.url || media?.$?.url || null,
          publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
          source: feed.name,
        };
      });
    }),
  );

  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      allItems.push(...result.value);
    } else {
      console.warn(`⚠ Feed "${FEEDS[i].name}" falhou:`, result.reason?.message ?? result.reason);
    }
  });

  const seen = new Set<string>();
  const unique = allItems.filter((item) => {
    if (!item.link || seen.has(item.link)) return false;
    seen.add(item.link);
    return true;
  });

  unique.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return unique.slice(0, MAX_ITEMS);
}

// ── Firestore REST API ──
function firestoreValue(value: string | null | Date): Record<string, unknown> {
  if (value === null) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  return { stringValue: value };
}

async function clearCollection(projectId: string, accessToken: string): Promise<number> {
  const listUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${COLLECTION}`;
  const res = await fetch(listUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) throw new Error(`Falha ao listar documentos: ${res.status} ${await res.text()}`);
  const data = (await res.json()) as { documents?: { name: string }[] };
  const documents = data.documents ?? [];

  await Promise.all(
    documents.map((doc) =>
      fetch(`https://firestore.googleapis.com/v1/${doc.name}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    ),
  );

  return documents.length;
}

async function saveItems(projectId: string, accessToken: string, items: NewsItem[]): Promise<void> {
  await Promise.all(
    items.map((item, i) => {
      const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${COLLECTION}/news_${i}`;
      const body = {
        fields: {
          title: firestoreValue(item.title),
          link: firestoreValue(item.link),
          image: firestoreValue(item.image),
          source: firestoreValue(item.source),
          publishedAt: firestoreValue(item.publishedAt),
          createdAt: firestoreValue(new Date()),
        },
      };
      return fetch(url, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }),
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Só o cron agendado no Supabase (ou um teste manual que você mesma
    // rodar) deve conseguir disparar isso — por isso o segredo compartilhado.
    const cronSecret = Deno.env.get("NEWS_CRON_SECRET");
    const providedSecret = req.headers.get("x-cron-secret");
    if (!cronSecret || providedSecret !== cronSecret) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const serviceAccountRaw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT");
    if (!serviceAccountRaw) {
      return new Response(JSON.stringify({ error: "FIREBASE_SERVICE_ACCOUNT não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const serviceAccount = JSON.parse(serviceAccountRaw) as ServiceAccount;

    console.log("📡 Buscando feeds RSS...");
    const items = await fetchAllFeeds();

    if (items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Nenhuma notícia encontrada nos feeds (todos falharam — ver logs)" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const deleted = await clearCollection(serviceAccount.project_id, accessToken);
    await saveItems(serviceAccount.project_id, accessToken, items);

    console.log(`✅ ${items.length} notícias salvas (${deleted} antigas removidas)`);

    return new Response(JSON.stringify({ ok: true, saved: items.length, deleted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Erro ao atualizar o Radar do Turismo:", err);
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
