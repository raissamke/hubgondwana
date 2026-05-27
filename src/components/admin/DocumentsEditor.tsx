import { useState } from "react";
import { Plus, Pencil, Trash2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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

import {
  COLLECTIONS,
  bulkSeed,
  removeDoc,
  reorderDocs,
  smartEmbed,
  upsertDoc,
} from "@/lib/content-store";
import {
  DEFAULT_DOCS,
  useInternalDocuments,
  type InternalDocumentDoc,
} from "@/hooks/useInternalDocuments";
import { SortableList } from "./SortableList";

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? `doc-${crypto.randomUUID()}`
    : `doc-${Date.now()}`;

export function DocumentsEditor() {
  const { documents, isLoading } = useInternalDocuments();
  const [dialog, setDialog] = useState<{ open: boolean; editing?: InternalDocumentDoc } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; label: string } | null>(null);

  const handleSeed = async () => {
    if (!confirm("Recarregar documentos padrão? Conteúdo personalizado será sobrescrito.")) return;
    try {
      await bulkSeed(COLLECTIONS.documents, DEFAULT_DOCS);
      toast.success("Documentos restaurados.");
    } catch {
      toast.error("Falha ao restaurar.");
    }
  };

  const handleReorder = async (ids: string[]) => {
    try {
      await reorderDocs(COLLECTIONS.documents, ids);
    } catch {
      toast.error("Falha ao reordenar.");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await removeDoc(COLLECTIONS.documents, confirmDelete.id);
      toast.success("Removido.");
    } catch {
      toast.error("Falha ao remover.");
    } finally {
      setConfirmDelete(null);
    }
  };

  if (isLoading) return <p className="text-muted-foreground">Carregando…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl text-foreground">Documentos Internos</h2>
          <p className="text-sm text-muted-foreground">Políticas e termos obrigatórios.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleSeed}><RotateCcw className="h-4 w-4" /> Restaurar padrão</Button>
          <Button size="sm" onClick={() => setDialog({ open: true })}><Plus className="h-4 w-4" /> Novo documento</Button>
        </div>
      </div>

      <SortableList
        items={documents}
        onReorder={handleReorder}
        renderItem={(d) => (
          <div className="flex items-start justify-between gap-2 px-2">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground">{d.title}</p>
              <p className="text-xs text-muted-foreground">Versão {d.version}</p>
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => setDialog({ open: true, editing: d })}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => setConfirmDelete({ id: d.id, label: d.title })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      />

      {dialog?.open && (
        <DocumentFormDialog editing={dialog.editing} nextOrder={documents.length} onClose={() => setDialog(null)} />
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover documento?</AlertDialogTitle>
            <AlertDialogDescription>"{confirmDelete?.label}" será removido.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DocumentFormDialog({
  editing,
  nextOrder,
  onClose,
}: {
  editing?: InternalDocumentDoc;
  nextOrder: number;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [embedInput, setEmbedInput] = useState(editing?.embedUrl ?? "");
  const [version, setVersion] = useState<string>(editing?.version?.toString() ?? "1");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim() || !embedInput.trim()) {
      toast.error("Preencha título e URL.");
      return;
    }
    setSaving(true);
    try {
      const doc: InternalDocumentDoc = {
        id: editing?.id ?? newId(),
        order: editing?.order ?? nextOrder,
        title: title.trim(),
        embedUrl: smartEmbed(embedInput.trim()),
        version: Number(version) || 1,
      };
      await upsertDoc(COLLECTIONS.documents, doc);
      toast.success("Documento salvo.");
      onClose();
    } catch {
      toast.error("Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Editar documento" : "Novo documento"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label>URL Google Drive/Slides</Label>
            <Input value={embedInput} onChange={(e) => setEmbedInput(e.target.value)} />
          </div>
          <div>
            <Label>Versão</Label>
            <Input type="number" value={version} onChange={(e) => setVersion(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
