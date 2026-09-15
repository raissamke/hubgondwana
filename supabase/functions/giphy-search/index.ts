import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

// Busca de GIFs para o Boletim de Bordo, usando a API do Giphy. A chave fica
// só aqui no servidor (GIPHY_API_KEY), nunca exposta no código do site: o
// front-end manda a palavra de busca e recebe de volta só os links dos GIFs.

const BodySchema = z.object({
  query: z.string().trim().min(1, "Escreva algo para buscar.").max(100),
});

type GiphyImageVariant = { url?: string };
type GiphyGif = {
  id: string;
  title?: string;
  images?: {
    fixed_width_small?: GiphyImageVariant;
    fixed_width?: GiphyImageVariant;
    downsized_medium?: GiphyImageVariant;
    original?: GiphyImageVariant;
  };
};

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

    const apiKey = Deno.env.get("GIPHY_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Giphy não configurado" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL("https://api.giphy.com/v1/gifs/search");
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("q", parsed.data.query);
    url.searchParams.set("limit", "16");
    url.searchParams.set("rating", "pg");
    url.searchParams.set("lang", "pt");

    const response = await fetch(url);
    if (!response.ok) {
      const detail = await response.text();
      console.error("[giphy-search] giphy error", response.status, detail);
      return new Response(JSON.stringify({ error: "Falha ao buscar GIFs" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const gifs: GiphyGif[] = Array.isArray(data?.data) ? data.data : [];

    const results = gifs.map((gif) => ({
      id: gif.id,
      title: gif.title || "GIF",
      previewUrl: gif.images?.fixed_width_small?.url || gif.images?.fixed_width?.url || "",
      gifUrl: gif.images?.downsized_medium?.url || gif.images?.original?.url || "",
    })).filter((gif) => gif.previewUrl && gif.gifUrl);

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[giphy-search]", err);
    return new Response(JSON.stringify({ error: "Erro inesperado" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
