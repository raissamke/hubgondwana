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
