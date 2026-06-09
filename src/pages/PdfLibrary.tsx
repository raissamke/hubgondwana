import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { ArrowLeft, BookOpen, ExternalLink, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";

import { HubNavbar } from "@/components/hub/HubNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import { toast } from "sonner";

type PdfItem = {
  id: string;
  nome: string;
  linkDrive: string;
  createdByName?: string | null;
};

const pdfSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome").max(120, "Máximo 120 caracteres"),
  linkDrive: z
    .string()
    .trim()
    .url("URL inválida")
    .refine((u) => /drive\.google\.com|docs\.google\.com/i.test(u), {
      message: "O link deve ser do Google Drive",
    }),
});

export default function PdfLibrary() {
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<PdfItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openForm, setOpenForm] = useState(false);
  const [nome, setNome] = useState("");
  const [linkDrive, setLinkDrive] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<PdfItem | null>(null);

  useEffect(() => {
    const q = query(collection(firebaseDb, "pdfLibrary"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setItems(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              nome: String(data.nome ?? ""),
              linkDrive: String(data.linkDrive ?? ""),
              createdByName: typeof data.createdByName === "string" ? data.createdByName : null,
            };
          }),
        );
        setLoading(false);
      },
      (err) => {
        console.error("[pdfLibrary] snapshot", err);
        toast.error("Erro ao carregar biblioteca", { description: err.message });
        setLoading(false);
      },
    );
    return unsub;
  }, []);

  async function handleSave() {
    const parsed = pdfSchema.safeParse({ nome, linkDrive });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      await addDoc(collection(firebaseDb, "pdfLibrary"), {
        nome: parsed.data.nome,
        linkDrive: parsed.data.linkDrive,
        createdAt: serverTimestamp(),
        createdBy: user.uid,
        createdByName: user.displayName ?? user.email ?? null,
      });
      toast.success("PDF adicionado");
      setNome("");
      setLinkDrive("");
      setOpenForm(false);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteDoc(doc(firebaseDb, "pdfLibrary", toDelete.id));
      toast.success("PDF removido");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao remover", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-5xl space-y-6 py-8">
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild size="sm" variant="outline">
            <Link to="/hub">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          <div className="flex-1">
            <h1 className="font-display text-3xl text-foreground flex items-center gap-2">
              <BookOpen className="h-7 w-7 text-primary" />
              Biblioteca | PDFs
            </h1>
            <p className="text-sm text-muted-foreground">
              Documentos compartilhados via Google Drive.
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setOpenForm(true)}>
              <Plus className="h-4 w-4" />
              Adicionar PDF
            </Button>
          )}
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <p className="text-muted-foreground">
              Nenhum PDF cadastrado{isAdmin ? " — adicione o primeiro." : "."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground line-clamp-2">
                    {item.nome}
                  </h3>
                  {item.createdByName && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Enviado por {item.createdByName}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button asChild className="flex-1" size="sm">
                    <a href={item.linkDrive} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      Abrir
                    </a>
                  </Button>
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setToDelete(item)}
                      aria-label="Excluir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Dialog open={openForm} onOpenChange={setOpenForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar PDF</DialogTitle>
            <DialogDescription>
              Cole o link público (ou compartilhado) do arquivo no Google Drive.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome do documento</Label>
              <Input
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={120}
                placeholder="Ex.: Manual do Colaborador 2026"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="link">Link do Google Drive</Label>
              <Input
                id="link"
                value={linkDrive}
                onChange={(e) => setLinkDrive(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenForm(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover PDF?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O arquivo no Drive não será afetado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
