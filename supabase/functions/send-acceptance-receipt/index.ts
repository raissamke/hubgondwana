import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const BodySchema = z.object({
  toEmail: z.string().email(),
  toName: z.string().min(1).max(160).default("Colaborador"),
  documentTitle: z.string().min(1).max(200),
  version: z.number().int().min(1),
  acceptedAt: z.string().min(1).max(80),
});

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

    const { toEmail, toName, documentTitle, version, acceptedAt } = parsed.data;
    const apiKey = Deno.env.get("SENDGRID_API_KEY");
    const from = Deno.env.get("SENDGRID_FROM_EMAIL");

    if (!apiKey || !from) {
      return new Response(JSON.stringify({ error: "E-mail não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;color:#1f2421;line-height:1.6">
        <h2 style="color:#2D5A27;margin-bottom:4px">Comprovante de leitura</h2>
        <p>Olá, ${toName}.</p>
        <p>Registramos a sua confirmação de ciência do documento interno abaixo:</p>
        <table style="border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:4px 12px 4px 0"><strong>Documento</strong></td><td>${documentTitle}</td></tr>
          <tr><td style="padding:4px 12px 4px 0"><strong>Versão</strong></td><td>v${version}</td></tr>
          <tr><td style="padding:4px 12px 4px 0"><strong>Data e hora</strong></td><td>${acceptedAt}</td></tr>
        </table>
        <p style="font-size:12px;color:#6b7280">Este e-mail é um comprovante automático do Gondwana Hub.</p>
      </div>`;

    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: toEmail, name: toName }] }],
        from: { email: from, name: "Gondwana Hub" },
        subject: `Comprovante de leitura — ${documentTitle} (v${version})`,
        content: [{ type: "text/html", value: html }],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("[send-acceptance-receipt] sendgrid error", response.status, detail);
      return new Response(JSON.stringify({ error: "Falha ao enviar e-mail" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[send-acceptance-receipt]", err);
    return new Response(JSON.stringify({ error: "Erro inesperado" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
