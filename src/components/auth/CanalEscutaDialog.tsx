import { useState } from "react";
import { MessageCircleHeart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const TOOLTIP_MESSAGE =
  "Sua voz faz parte da nossa jornada! O Canal de Escuta é um espaço seguro para compartilhar, sem se identificar, ideias, sugestões, percepções ou situações sobre o nosso dia a dia. Porque ouvir as pessoas também faz parte do caminho para construirmos, juntos, um ambiente cada vez melhor.";

const MAX_LENGTH = 5000;

/**
 * Botão discreto no canto superior direito da tela de login (antes de
 * qualquer autenticação), que abre um formulário 100% anônimo. Nada aqui é
 * salvo em nenhum banco: a mensagem só passa pela function do Supabase, que
 * envia direto por e-mail para o RH e não grava nada.
 */
export function CanalEscutaDialog() {
  const [open, setOpen] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [sending, setSending] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (sending) return;
    setOpen(next);
    if (!next) setMensagem("");
  };

  const handleSubmit = async () => {
    const trimmed = mensagem.trim();
    if (!trimmed) {
      toast({ title: "Escreva sua manifestação antes de enviar." });
      return;
    }

    setSending(true);
    try {
      const { error } = await supabase.functions.invoke("send-canal-escuta", {
        body: { mensagem: trimmed },
      });
      if (error) throw error;

      toast({
        title: "Manifestação enviada",
        description: "Obrigado por compartilhar. Sua mensagem foi enviada de forma anônima para o RH.",
      });
      setMensagem("");
      setOpen(false);
    } catch (err) {
      console.error("[CanalEscutaDialog]", err);
      toast({
        title: "Não foi possível enviar agora",
        description: "Tente novamente em instantes.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-soft backdrop-blur-sm transition-all duration-200 hover:border-primary/30 hover:text-primary sm:right-6 sm:top-6"
          >
            <MessageCircleHeart className="h-3.5 w-3.5" />
            Canal de Escuta
          </button>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-[260px] text-xs leading-relaxed">
          {TOOLTIP_MESSAGE}
        </TooltipContent>
      </Tooltip>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-foreground">
            Canal de Escuta
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">Queremos ouvir você!</p>
          <p>
            Criamos este canal para que todos possam compartilhar, de forma anônima e
            segura, percepções, sugestões, dúvidas ou situações que estejam acontecendo
            no dia a dia da empresa. Você pode sempre conversar com seu gestor e RH, mas
            quando preferir compartilhar algo sem se identificar, pode usar este canal.
          </p>
          <p>
            Você pode falar sobre clima, relacionamento, gestão, processos, ambiente de
            trabalho ou qualquer outro assunto que considere importante.
          </p>
          <p>
            Não é preciso se identificar. A ideia é criar um espaço de escuta sincera,
            respeito e confiança, que nos ajude a entender o que está funcionando bem e
            o que podemos melhorar juntos.
          </p>
          <p className="font-semibold text-foreground">
            Sua voz é importante. Fale com a gente!
          </p>
        </div>

        <Textarea
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value.slice(0, MAX_LENGTH))}
          placeholder="Escreva aqui sua manifestação..."
          rows={6}
          maxLength={MAX_LENGTH}
          disabled={sending}
          className="resize-none"
        />
        <p className="text-right text-[11px] text-muted-foreground">
          {mensagem.length}/{MAX_LENGTH}
        </p>

        <Button onClick={handleSubmit} disabled={sending || !mensagem.trim()} size="lg" className="w-full">
          {sending ? "Enviando..." : "Enviar de forma anônima"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
