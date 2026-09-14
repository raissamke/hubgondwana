import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bug, ImagePlus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const MAX_LENGTH = 2000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4MB, folga segura para caber no e-mail

type Attachment = {
  name: string;
  type: string;
  base64: string;
  previewUrl: string;
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // remove o prefixo "data:image/png;base64,", a function só quer o base64 puro
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Botão discreto na barra de navegação para qualquer pessoa logada reportar
 * um bug: um texto curto explicando o problema, com a opção de anexar um
 * print de tela. Não fica salvo em nenhum lugar do Hub, vai direto por
 * e-mail para quem cuida do produto, junto com a página onde a pessoa
 * estava e o nome dela (útil para reproduzir o problema).
 */
export function BugReportDialog() {
  const { profile } = useAuth();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [sending, setSending] = useState(false);

  const reset = () => {
    setMensagem("");
    setAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenChange = (next: boolean) => {
    if (sending) return;
    setOpen(next);
    if (!next) reset();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Só é possível anexar imagens (print de tela)." });
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast({ title: "Imagem muito grande", description: "Tente um print de até 4MB." });
      e.target.value = "";
      return;
    }

    try {
      const base64 = await readFileAsBase64(file);
      setAttachment({
        name: file.name,
        type: file.type,
        base64,
        previewUrl: URL.createObjectURL(file),
      });
    } catch (err) {
      console.error("[BugReportDialog] falha ao ler imagem", err);
      toast({ title: "Não foi possível ler essa imagem" });
    }
  };

  const removeAttachment = () => {
    setAttachment(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async () => {
    const trimmed = mensagem.trim();
    if (!trimmed) {
      toast({ title: "Descreva o problema antes de enviar." });
      return;
    }

    setSending(true);
    try {
      const { error } = await supabase.functions.invoke("send-bug-report", {
        body: {
          mensagem: trimmed,
          pagina: location.pathname,
          nome: profile?.name ?? null,
          email: profile?.email ?? null,
          imagemBase64: attachment?.base64 ?? null,
          imagemNome: attachment?.name ?? null,
          imagemTipo: attachment?.type ?? null,
        },
      });
      if (error) throw error;

      toast({
        title: "Bug reportado!",
        description: "Obrigado por avisar, já vamos olhar isso.",
      });
      setOpen(false);
      reset();
    } catch (err) {
      console.error("[BugReportDialog]", err);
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
      <DialogTrigger asChild>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              <Bug className="h-4 w-4" />
              <span className="hidden sm:inline">Encontrou um bug? Avise aqui</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            Reportar um bug
          </TooltipContent>
        </Tooltip>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reportar um bug</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Descreva o que aconteceu. Se puder, anexe um print da tela, isso ajuda muito a
            entender e corrigir mais rápido.
          </p>

          <Textarea
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value.slice(0, MAX_LENGTH))}
            placeholder="O que estava tentando fazer? O que aconteceu de errado?"
            rows={5}
            maxLength={MAX_LENGTH}
            disabled={sending}
            className="resize-none"
          />
          <p className="text-right text-[11px] text-muted-foreground">
            {mensagem.length}/{MAX_LENGTH}
          </p>

          {attachment ? (
            <div className="relative w-fit">
              <img
                src={attachment.previewUrl}
                alt="Print anexado"
                className="max-h-40 rounded-lg border border-border object-contain"
              />
              <button
                type="button"
                onClick={removeAttachment}
                disabled={sending}
                aria-label="Remover imagem"
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card shadow-soft"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={sending}
              onClick={() => fileInputRef.current?.click()}
              className="w-fit"
            >
              <ImagePlus className="h-4 w-4" />
              Anexar print
            </Button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <Button onClick={handleSubmit} disabled={sending || !mensagem.trim()} size="lg" className="w-full">
            {sending ? "Enviando..." : "Enviar report"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
