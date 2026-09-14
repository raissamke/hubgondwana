import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

// Canal de Escuta: recebe uma manifestação anônima (sem login, sem nome,
// sem e-mail de quem enviou) e repassa por e-mail para o RH. De propósito,
// esta function não grava nada em nenhum banco: o texto passa só por aqui,
// vira um e-mail via Brevo, e não fica nenhum registro do lado do Hub.
//
// Usa os mesmos segredos (BREVO_API_KEY / BREVO_FROM_EMAIL) já configurados
// no projeto Supabase para a function send-acceptance-receipt — não precisa
// configurar nada de novo, as duas lêem os mesmos segredos de projeto.

const HR_EMAIL = "rh@gondwanabrasil.com.br";

const BodySchema = z.object({
  mensagem: z.string().trim().min(1, "Escreva sua manifestação antes de enviar.").max(5000),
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

    const { mensagem } = parsed.data;
    const apiKey = Deno.env.get("BREVO_API_KEY");
    const from = Deno.env.get("BREVO_FROM_EMAIL");

    if (!apiKey || !from) {
      return new Response(JSON.stringify({ error: "E-mail não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Escapa HTML básico para a mensagem não quebrar o corpo do e-mail nem
    // permitir injeção de marcação vinda de quem preencheu o formulário.
    const mensagemSegura = mensagem
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>");

    const recebidoEm = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;color:#1f2421;line-height:1.6">
        <h2 style="color:#2D5A27;margin-bottom:4px">Nova manifestação — Canal de Escuta</h2>
        <p style="font-size:12px;color:#6b7280">Recebida em ${recebidoEm} · Envio anônimo, sem identificação de quem escreveu.</p>
        <div style="margin-top:16px;padding:16px;border:1px solid #e5e7eb;border-radius:8px;background:#fafaf8">
          ${mensagemSegura}
        </div>
      </div>`;

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: from, name: "Canal de Escuta · Gondwana Hub" },
        to: [{ email: HR_EMAIL }],
        subject: "Nova manifestação recebida no Canal de Escuta",
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("[send-canal-escuta] brevo error", response.status, detail);
      return new Response(JSON.stringify({ error: "Falha ao enviar e-mail" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[send-canal-escuta]", err);
    return new Response(JSON.stringify({ error: "Erro inesperado" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
