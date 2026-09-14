import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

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
    const apiKey = Deno.env.get("SENDGRID_API_KEY");
    const from = Deno.env.get("SENDGRID_FROM_EMAIL");

    if (!apiKey || !from) {
      return new Response(JSON.stringify({ error: "E-mail não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const mensagemSegura = mensagem
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br />");

    const recebidoEm = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

    const html = `
      


        

Nova manifestação — Canal de Escuta


        

Recebida em ${recebidoEm} · Envio anônimo, sem identificação de quem escreveu.


        


          ${mensagemSegura}
        


      

`;

    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: HR_EMAIL }] }],
        from: { email: from, name: "Canal de Escuta · Gondwana Hub" },
        subject: "Nova manifestação recebida no Canal de Escuta",
        content: [{ type: "text/html", value: html }],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("[send-canal-escuta] sendgrid error", response.status, detail);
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
