const functions = require("firebase-functions");
const admin = require("firebase-admin");
const sgMail = require("@sendgrid/mail");
const RSSParser = require("rss-parser");

admin.initializeApp();


const DOCUMENT_TITLES = {
  "doc-politica-privacidade": "Política de Privacidade",
  "doc-codigo-conduta": "Código de Conduta",
};

exports.onDocumentAccepted = functions.firestore
  .document("document_acceptances/{docId}")
  .onCreate(async (snap) => {
    const data = snap.data();
    const { userEmail, documentId, acceptedAt } = data;

    if (!userEmail || !documentId) {
      console.error("Missing userEmail or documentId");
      return null;
    }

    const apiKey = functions.config().sendgrid?.api_key;
    const fromEmail = functions.config().sendgrid?.from_email;

    if (!apiKey || !fromEmail) {
      console.error("SendGrid config missing. Set sendgrid.api_key and sendgrid.from_email");
      return null;
    }

    sgMail.setApiKey(apiKey);

    const title = DOCUMENT_TITLES[documentId] || documentId;
    const date = acceptedAt?.toDate
      ? acceptedAt.toDate().toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleDateString("pt-BR");

    const msg = {
      to: userEmail,
      from: fromEmail,
      subject: `Confirmação de ciência — ${title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #f9f9f9;">
          <div style="background: white; border-radius: 8px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
            <h2 style="color: #1a1a1a; margin-top: 0;">Confirmação de Ciência</h2>
            <p style="color: #333;">Olá,</p>
            <p style="color: #333;">Registramos que você leu e confirmou ciência do documento:</p>
            <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 16px; margin: 20px 0; border-radius: 4px;">
              <strong style="color: #166534;">${title}</strong>
            </div>
            <p style="color: #333;"><strong>Data de confirmação:</strong><br/>${date}</p>
            <p style="color: #666; font-size: 14px;">Você pode consultar este e outros documentos na aba <strong>Documentos Internos</strong> do Hub.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
            <p style="color: #999; font-size: 12px;">Equipe Gondwana</p>
          </div>
        </div>
      `,
    };

    try {
      await sgMail.send(msg);
      console.log(`Email sent to ${userEmail} for document ${documentId}`);
    } catch (error) {
      console.error("SendGrid error:", error?.response?.body || error.message);
    }

    return null;
  });

// ─────────────────────────────────────────────────────────────
// Radar do Turismo — atualização diária automática
// Lê feeds RSS e regrava a coleção `news_radar` no Firestore.
// Agendado para rodar todo dia às 06:00 (horário de Brasília).
// ─────────────────────────────────────────────────────────────

const NEWS_COLLECTION = "news_radar";
const NEWS_MAX_ITEMS = 10;
const NEWS_FEEDS = [
  { name: "Skift", url: "https://skift.com/feed/" },
  { name: "Travelife", url: "https://travelifestaybetter.com/feed/" },
  { name: "Embratur", url: "https://embratur.com.br/feed/" },
];

async function fetchNewsItems() {
  const parser = new RSSParser();
  const all = [];

  const results = await Promise.allSettled(
    NEWS_FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      return (parsed.items || []).map((item) => ({
        title: item.title || "",
        link: item.link || "",
        image:
          item.enclosure?.url ||
          item["media:content"]?.$.url ||
          null,
        publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
        source: feed.name,
      }));
    })
  );

  for (const r of results) {
    if (r.status === "fulfilled") all.push(...r.value);
    else console.warn("Feed falhou:", r.reason?.message || r.reason);
  }

  const seen = new Set();
  const unique = all.filter((i) => {
    if (!i.link || seen.has(i.link)) return false;
    seen.add(i.link);
    return true;
  });

  unique.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
  return unique.slice(0, NEWS_MAX_ITEMS);
}

async function refreshNewsRadar() {
  const db = admin.firestore();
  const items = await fetchNewsItems();

  if (items.length === 0) {
    console.warn("Nenhuma notícia obtida — coleção mantida.");
    return { updated: 0 };
  }

  // Limpa coleção antiga
  const snap = await db.collection(NEWS_COLLECTION).get();
  const delBatch = db.batch();
  snap.docs.forEach((d) => delBatch.delete(d.ref));
  await delBatch.commit();

  // Grava novas notícias
  const batch = db.batch();
  items.forEach((item, i) => {
    const ref = db.collection(NEWS_COLLECTION).doc(`news_${i}`);
    batch.set(ref, {
      title: item.title,
      link: item.link,
      image: item.image,
      source: item.source,
      publishedAt: item.publishedAt,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });
  await batch.commit();

  console.log(`Radar do Turismo atualizado — ${items.length} itens.`);
  return { updated: items.length };
}

// Execução diária — 06:00 BRT (America/Sao_Paulo)
exports.scheduledNewsUpdate = functions
  .runWith({ timeoutSeconds: 120, memory: "256MB" })
  .pubsub.schedule("0 6 * * *")
  .timeZone("America/Sao_Paulo")
  .onRun(async () => {
    try {
      await refreshNewsRadar();
    } catch (err) {
      console.error("Falha ao atualizar Radar do Turismo:", err);
    }
    return null;
  });

// Execução manual via HTTP (útil para testar/forçar atualização).
// Após deploy, chame: https://<region>-<project>.cloudfunctions.net/manualNewsUpdate
exports.manualNewsUpdate = functions
  .runWith({ timeoutSeconds: 120, memory: "256MB" })
  .https.onRequest(async (_req, res) => {
    try {
      const result = await refreshNewsRadar();
      res.status(200).json({ ok: true, ...result });
    } catch (err) {
      console.error(err);
      res.status(500).json({ ok: false, error: err.message });
    }
  });
