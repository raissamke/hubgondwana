import { useCallback, useEffect, useRef, useState } from "react";
import { FileText, CheckCircle2, AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { useAuth } from "@/contexts/AuthContext";
import {
  getAcceptedDocIds,
  acceptDocument,
  type InternalDocument,
} from "@/lib/documents";
import { useInternalDocuments } from "@/hooks/useInternalDocuments";
import { toast } from "sonner";
import emailjs from "@emailjs/browser";

const EMAILJS_PUBLIC_KEY = "a5AnQdPcBowJefr40";

export default function Documents() {
  const { user } = useAuth();
  const [acceptedIds, setAcceptedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeDoc, setActiveDoc] = useState<InternalDocument | null>(null);
  const [canAccept, setCanAccept] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { documents } = useInternalDocuments();

  useEffect(() => {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }, []);

  useEffect(() => {
    if (!user) return;
    getAcceptedDocIds(user.uid)
      .then(setAcceptedIds)
      .finally(() => setLoading(false));
  }, [user]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const scrolled = el.scrollTop + el.clientHeight;
    const total = el.scrollHeight;
    if (scrolled >= total * 0.95) {
      setCanAccept(true);
    }
  }, []);

  const openDoc = (doc: InternalDocument) => {
    setActiveDoc(doc);
    setCanAccept(false);
  };

  const closeDoc = () => {
    setActiveDoc(null);
    setCanAccept(false);
  };

  const handleAccept = async () => {
    if (!user || !activeDoc) return;
    setAccepting(true);
    try {
      await acceptDocument(user.uid, user.email ?? "", activeDoc.id);
      setAcceptedIds((prev) => new Set(prev).add(activeDoc.id));

      // Envia e-mail via EmailJS com await para debug
      try {
        const emailResult = await emailjs.send(
          "service_y40l2fe",
          "template_fiawq1h",
          {
            user_name: user.displayName ?? user.email ?? "Usuário",
            user_email: user.email ?? "",
            document_name: activeDoc.title,
            date: new Date().toLocaleString("pt-BR"),
          },
        );
        console.log("EmailJS enviado com sucesso:", emailResult);
      } catch (emailErr) {
        console.error("EmailJS falhou:", emailErr);
        toast.error("Ciência registrada, mas falha ao enviar e-mail.");
      }

      toast.success("Confirmação de ciência registrada com sucesso.");
      closeDoc();
    } catch (err) {
      console.error(err);
      toast.error("Erro ao registrar ciência. Tente novamente.");
    } finally {
      setAccepting(false);
    }
  };

  const alreadyAccepted = activeDoc ? acceptedIds.has(activeDoc.id) : false;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />

      <main className="container py-8 sm:py-12">
        <div className="mb-8">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              Documentos Internos
            </h1>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Centro oficial de políticas e compliance da Gondwana. Leia cada
            documento e registre sua ciência.
          </p>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => {
              const accepted = acceptedIds.has(doc.id);
              return (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-foreground">
                        {doc.title}
                      </h3>
                      <Badge
                        variant={accepted ? "default" : "destructive"}
                        className={
                          accepted
                            ? "bg-green-600 text-white hover:bg-green-700"
                            : "bg-red-500/90 text-white hover:bg-red-600"
                        }
                      >
                        {accepted ? (
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Ciente
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" /> Pendente
                          </span>
                        )}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Versão {doc.version}
                    </p>
                  </div>
                  <Button
                    className="mt-4 w-full"
                    variant={accepted ? "outline" : "default"}
                    onClick={() => openDoc(doc)}
                  >
                    {accepted ? "Consultar documento" : "Ler documento"}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Document viewer modal */}
      {activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative flex h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-card shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="font-display text-lg font-bold text-foreground">
                {activeDoc.title}
              </h2>
              <button
                onClick={closeDoc}
                className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable iframe container */}
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto"
            >
              <iframe
                src={activeDoc.embedUrl}
                className="h-[200vh] w-full border-0"
                title={activeDoc.title}
                allow="autoplay"
              />
            </div>

            {/* Footer */}
            {!alreadyAccepted && (
              <div className="border-t border-border px-6 py-4">
                <Button
                  onClick={handleAccept}
                  disabled={!canAccept || accepting}
                  className="w-full"
                >
                  {accepting
                    ? "Registrando..."
                    : canAccept
                      ? "Li e estou ciente"
                      : "Role até o final para confirmar ciência"}
                </Button>
                {!canAccept && (
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    É necessário rolar até o final do documento para habilitar a
                    confirmação.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
