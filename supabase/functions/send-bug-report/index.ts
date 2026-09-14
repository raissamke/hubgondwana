import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

// Reporte de bug: qualquer pessoa logada no Hub pode descrever um problema e,
// opcionalmente, anexar um print de tela. Não fica salvo em nenhum banco do
// Hub, vira um e-mail (com o print como anexo, se houver) via Brevo direto
// para quem cuida do produto.
//
// Usa os mesmos segredos (BREVO_API_KEY / BREVO_FROM_EMAIL) já configurados
// no projeto para as outras functions de e-mail, não precisa configurar
// nada novo.

const DEST_EMAIL = "marketing@gondwanabrasil.com.br";
const MAX_IMAGE_BASE64_CHARS = 6_000_000; // ~4.3MB de imagem original, com folga

const BodySchema = z.object({
  mensagem: z.string().trim().min(1, "Descreva o problema antes de enviar.").max(2000),
  pagina: z.string().max(300).nullable().optional(),
  nome: z.string().max(200).nullable().optional(),
  email: z.string().max(200).nullable().optional(),
  imagemBase64: z.string().max(MAX_IMAGE_BASE64_CHARS).nullable().optional(),
  imagemNome: z.string().max(200).nullable().optional(),
  imagemTipo: z.string().max(100).nullable().optional(),
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/\n/g, "<br>");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.flatten().fieldErrors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { mensagem, pagina, nome, email, imagemBase64, imagemNome } = parsed.data;
    const apiKey = Deno.env.get("BREVO_API_KEY");
    const from = Deno.env.get("BREVO_FROM_EMAIL");

    if (!apiKey || !from) {
      return new Response(JSON.stringify({ error: "E-mail não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const recebidoEm = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

    const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f9f9f9; margin: 0; padding: 24px; }
    .card { background: #fff; border-radius: 12px; padding: 28px; max-width: 600px; margin: 0 auto; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
    .badge { display: inline-block; background: #c0392b; color: #fff; border-radius: 4px; padding: 2px 10px; font-size: 13px; font-weight: 700; letter-spacing: 0.05em; }
    h1 { font-size: 18px; margin: 20px 0 4px; color: #1a1a1a; }
    p { margin: 6px 0; font-size: 14px; color: #444; }
    .msg-box { background: #f5f5f5; border-left: 4px solid #27ae60; border-radius: 6px; padding: 16px; margin-top: 16px; font-size: 14px; line-height: 1.6; color: #222; white-space: pre-wrap; }
    .footer { margin-top: 20px; font-size: 12px; color: #999; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">🐞 Novo bug reportado no Gondwana Hub</div>

    <h1>Recebido em</h1>
    <p>${recebidoEm}</p>

    <h1>Quem reportou</h1>
    <p>${escapeHtml(nome || "Não identificado")}${email ? ` (${escapeHtml(email)})` : ""}</p>

    <h1>Página</h1>
    <p>${escapeHtml(pagina || "Não informada")}</p>

    <div class="msg-box">${escapeHtml(mensagem)}</div>

    ${imagemBase64 ? '<p style="margin-top:16px;color:#888;font-size:13px;">📎 Print de tela anexado a este e-mail.</p>' : ""}

    <div class="footer">Gondwana Hub · Feedback automático</div>
  </div>
</body>
</html>
`;

    const payload: Record<string, unknown> = {
      sender: { email: from, name: "Gondwana Hub · Bugs" },
      to: [{ email: DEST_EMAIL }],
      subject: `[Bug] Gondwana Hub · ${pagina || "página não informada"}`,
      htmlContent: html,
    };

    if (imagemBase64 && imagemNome) {
      payload.attachment = [{ content: imagemBase64, name: imagemNome }];
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("[send-bug-report] brevo error", response.status, detail);
      return new Response(JSON.stringify({ error: "Falha ao enviar e-mail" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[send-bug-report]", err);
    return new Response(JSON.stringify({ error: "Erro inesperado" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
