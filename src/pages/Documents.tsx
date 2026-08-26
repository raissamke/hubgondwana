import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { useAuth } from "@/contexts/AuthContext";
import {
  subscribeToDocuments,
  getAcceptedDocKeys,
  acceptDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  seedDefaultDocuments,
  type InternalDocument,
} from "@/lib/documents";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";


const documentSchema = z.object({
  title: z.string().trim().min(1, "Informe o título").max(120, "Máximo de 120 caracteres"),
  driveUrl: z
    .string()
    .trim()
    .url("Informe uma URL válida")
    .refine((v) => /drive\.google\.com|docs\.google\.com/.test(v), {
      message: "O link precisa ser do Google Drive/Docs",
    }),
  version: z.coerce.number().int("Versão deve ser inteira").min(1, "Versão mínima é 1"),
});

const getErrorMessage = (err: unknown) => {
  if (typeof err === "object" && err !== null) {
    const e = err as { code?: string; message?: string };
    return [e.code, e.message].filter(Boolean).join(" — ");
  }
  return String(err);
};

export default function Documents() {
  const { user, isAdmin } = useAuth();
  const [documents, setDocuments] = useState<InternalDocument[]>([]);
  const [isFallback, setIsFallback] = useState(false);
  const [acceptedKeys, setAcceptedKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeDoc, setActiveDoc] = useState<InternalDocument | null>(null);
  const [canAccept, setCanAccept] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<InternalDocument | null>(null);
  const [form, setForm] = useState({ title: "", driveUrl: "", version: "1" });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InternalDocument | null>(null);




  useEffect(() => {
    const unsubscribe = subscribeToDocuments((docs, fallback) => {
      setDocuments(docs);
      setIsFallback(fallback);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;
    getAcceptedDocKeys(user.uid)
      .then(setAcceptedKeys)
      .catch((err) => {
        console.error(err);
        toast.error(`Erro ao carregar ciências: ${getErrorMessage(err)}`);
      })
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
      await acceptDocument(
        user.uid,
        user.email ?? "",
        activeDoc.id,
        activeDoc.version,
      );
      setAcceptedKeys((prev) =>
        new Set(prev).add(`${activeDoc.id}_v${activeDoc.version}`),
      );

      try {
        const { error } = await supabase.functions.invoke("send-acceptance-receipt", {
          body: {
            toEmail: user.email ?? "",
            toName: user.displayName ?? user.email ?? "Colaborador",
            documentTitle: activeDoc.title,
            version: activeDoc.version,
            acceptedAt: new Date().toLocaleString("pt-BR"),
          },
        });
        if (error) throw error;
      } catch (emailErr) {
        console.error("Comprovante por e-mail falhou:", emailErr);
        toast.error("Ciência registrada, mas falha ao enviar o comprovante por e-mail.");
      }


      toast.success("Confirmação de ciência registrada com sucesso.");
      closeDoc();
    } catch (err) {
      console.error(err);
      toast.error(`Erro ao registrar ciência: ${getErrorMessage(err)}`);
    } finally {
      setAccepting(false);
    }
  };

  const openCreate = () => {
    setEditingDoc(null);
    setForm({ title: "", driveUrl: "", version: "1" });
    setEditorOpen(true);
  };

  const openEdit = (doc: InternalDocument) => {
    setEditingDoc(doc);
    setForm({
      title: doc.title,
      driveUrl: doc.driveUrl || doc.embedUrl,
      version: String(doc.version),
    });
    setEditorOpen(true);
  };

  const handleSave = async () => {
    const parsed = documentSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message ?? "Dados inválidos");
      return;
    }

    const payload = {
      title: form.title.trim(),
      driveUrl: form.driveUrl.trim(),
      version: Number(form.version),
    };

    setSaving(true);
    try {
      if (isFallback) {
        // primeira gravação: semeia os documentos padrão para não perdê-los
        await seedDefaultDocuments();
      }

      if (editingDoc) {
        await updateDocument(editingDoc.id, payload);
      } else {
        await createDocument({ ...payload, order: documents.length });
      }

      toast.success("Documento salvo com sucesso.");
      setEditorOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(`Erro ao salvar documento: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (isFallback) await seedDefaultDocuments();
      await deleteDocument(deleteTarget.id);
      toast.success("Documento excluído.");
    } catch (err) {
      console.error(err);
      toast.error(`Erro ao excluir: ${getErrorMessage(err)}`);
    } finally {
      setDeleteTarget(null);
    }
  };

  const alreadyAccepted = activeDoc
    ? acceptedKeys.has(`${activeDoc.id}_v${activeDoc.version}`)
    : false;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />

      <main className="container py-8 sm:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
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
          {isAdmin && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Adicionar documento
            </Button>
          )}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => {
              const accepted = acceptedKeys.has(`${doc.id}_v${doc.version}`);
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
                  {isAdmin && (
                    <div className="mt-2 flex gap-2">
                      <Button
                        className="flex-1"
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(doc)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(doc)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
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

      {/* Admin editor */}
      <Dialog onOpenChange={setEditorOpen} open={editorOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDoc ? "Editar documento" : "Adicionar documento"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="doc-title">Título</Label>
              <Input
                id="doc-title"
                maxLength={120}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex.: Política de Privacidade"
                value={form.title}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-url">Link do Google Drive</Label>
              <Input
                id="doc-url"
                onChange={(e) =>
                  setForm((f) => ({ ...f, driveUrl: e.target.value }))
                }
                placeholder="https://drive.google.com/file/d/.../view"
                value={form.driveUrl}
              />
              <p className="text-xs text-muted-foreground">
                O link é convertido automaticamente para visualização embutida.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="doc-version">Versão</Label>
              <Input
                id="doc-version"
                min={1}
                onChange={(e) =>
                  setForm((f) => ({ ...f, version: e.target.value }))
                }
                type="number"
                value={form.version}
              />
              <p className="text-xs text-muted-foreground">
                Ao aumentar a versão, todos precisam registrar ciência novamente.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setEditorOpen(false)} variant="outline">
              Cancelar
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        open={!!deleteTarget}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir documento?</AlertDialogTitle>
            <AlertDialogDescription>
              O documento "{deleteTarget?.title}" será removido da lista. As
              ciências já registradas permanecem no histórico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
