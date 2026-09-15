import { useEffect, useRef, useState } from "react";
import { Clapperboard, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";

export type GifResult = {
  id: string;
  title: string;
  previewUrl: string;
  gifUrl: string;
};

const SEARCH_DEBOUNCE_MS = 400;

/**
 * Busca de GIFs (via Giphy, por trás da function `giphy-search`, que guarda
 * a chave da API no servidor). Ao escolher um GIF, ele não é enviado para
 * nenhum armazenamento nosso: como o Giphy já hospeda a imagem, a gente só
 * guarda o link dela junto com o post.
 */
export function GifPicker({ onSelect }: { onSelect: (gif: GifResult) => void }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [errored, setErrored] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!open) return;
    window.clearTimeout(debounceRef.current);

    const query = term.trim() || "viagem";
    debounceRef.current = window.setTimeout(async () => {
      setLoading(true);
      setErrored(false);
      try {
        const { data, error } = await supabase.functions.invoke("giphy-search", {
          body: { query },
        });
        if (error) throw error;
        setResults((data?.results as GifResult[]) ?? []);
      } catch (err) {
        console.error("[GifPicker]", err);
        setErrored(true);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(debounceRef.current);
  }, [term, open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
          <Clapperboard className="h-4 w-4" />
          GIF
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="border-b border-border p-3">
          <Input
            placeholder="Buscar GIF..."
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="text-sm"
            autoFocus
          />
        </div>
        <ScrollArea className="h-64">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {!loading && errored && (
            <p className="p-4 text-center text-xs text-muted-foreground">
              Não foi possível buscar GIFs agora. Tente de novo em instantes.
            </p>
          )}

          {!loading && !errored && results.length === 0 && (
            <p className="p-4 text-center text-xs text-muted-foreground">
              Nenhum GIF encontrado para essa busca.
            </p>
          )}

          {!loading && !errored && results.length > 0 && (
            <div className="grid grid-cols-2 gap-1 p-1">
              {results.map((gif) => (
                <button
                  key={gif.id}
                  onClick={() => {
                    onSelect(gif);
                    setOpen(false);
                  }}
                  className="overflow-hidden rounded-lg border border-border transition-opacity hover:opacity-80"
                >
                  <img src={gif.previewUrl} alt={gif.title} className="aspect-video w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
