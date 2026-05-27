import { useState } from "react";
import { Plus, Pencil, Trash2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  parseYoutubeId,
  removeDoc,
  reorderDocs,
  smartEmbed,
  upsertDoc,
} from "@/lib/content-store";
import { useOnboardingSteps, type OnboardingStepDoc } from "@/hooks/useOnboardingSteps";
import { ONBOARDING_STEPS as DEFAULT_ONBOARDING, type OnboardingStepType } from "@/components/onboarding/onboarding-data";
import { SortableList } from "./SortableList";

const newId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

const TYPE_LABEL: Record<OnboardingStepType, string> = {
  welcome: "Boas-vindas",
  video: "Vídeo",
  slides: "Slides/PDF",
  "documents-info": "Aviso de documentos",
  library: "Biblioteca (vários documentos)",
  completion: "Conclusão",
};

export function OnboardingEditor() {
  const { steps, isLoading } = useOnboardingSteps();
  const [dialog, setDialog] = useState<{ open: boolean; editing?: OnboardingStepDoc } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; label: string } | null>(null);

  const stepDocs: OnboardingStepDoc[] = steps.map((s, idx) => ({ ...(s as OnboardingStepDoc), order: idx }));

  const handleSeed = async () => {
    if (!confirm("Recarregar o onboarding padrão? Conteúdo personalizado será sobrescrito.")) return;
    try {
      await bulkSeed(
        COLLECTIONS.onboarding,
        DEFAULT_ONBOARDING.map((s, i) => ({ ...s, order: i })),
      );
      toast.success("Onboarding restaurado.");
    } catch {
      toast.error("Falha ao restaurar.");
    }
  };

  const handleReorder = async (ids: string[]) => {
    try {
      await reorderDocs(COLLECTIONS.onboarding, ids);
    } catch {
      toast.error("Falha ao reordenar.");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await removeDoc(COLLECTIONS.onboarding, confirmDelete.id);
      toast.success("Passo removido.");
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
          <h2 className="font-display text-xl text-foreground">Onboarding (Módulo 0)</h2>
          <p className="text-sm text-muted-foreground">Arraste para reordenar.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleSeed}><RotateCcw className="h-4 w-4" /> Restaurar padrão</Button>
          <Button size="sm" onClick={() => setDialog({ open: true })}><Plus className="h-4 w-4" /> Novo passo</Button>
        </div>
      </div>

      <SortableList
        items={stepDocs}
        onReorder={handleReorder}
        renderItem={(s) => (
          <div className="flex items-start justify-between gap-2 px-2">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground">
                {s.icon} {s.title}
              </p>
              <p className="text-xs text-muted-foreground">{TYPE_LABEL[s.type]} · {s.subtitle}</p>
            </div>
            <div className="flex gap-1">
              <Button size="icon" variant="ghost" onClick={() => setDialog({ open: true, editing: s })}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => setConfirmDelete({ id: s.id, label: s.title })}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      />

      {dialog?.open && (
        <StepFormDialog editing={dialog.editing} nextOrder={stepDocs.length} onClose={() => setDialog(null)} />
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover passo?</AlertDialogTitle>
            <AlertDialogDescription>"{confirmDelete?.label}" será removido permanentemente.</AlertDialogDescription>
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

function StepFormDialog({
  editing,
  nextOrder,
  onClose,
}: {
  editing?: OnboardingStepDoc;
  nextOrder: number;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [subtitle, setSubtitle] = useState(editing?.subtitle ?? "");
  const [icon, setIcon] = useState(editing?.icon ?? "✨");
  const [type, setType] = useState<OnboardingStepType>(editing?.type ?? "video");
  const [videoInput, setVideoInput] = useState(editing?.videoId ?? "");
  const [embedInput, setEmbedInput] = useState(editing?.embedUrl ?? "");
  const [totalPages, setTotalPages] = useState<string>(editing?.totalPages?.toString() ?? "");
  const [libraryItems, setLibraryItems] = useState(
    editing?.libraryItems ?? [{ id: newId(), title: "", embedUrl: "", totalPages: 10 }],
  );
  const [saving, setSaving] = useState(false);

  const updateLib = (idx: number, patch: Partial<{ title: string; embedUrl: string; totalPages: number }>) =>
    setLibraryItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const addLib = () => setLibraryItems((prev) => [...prev, { id: newId(), title: "", embedUrl: "", totalPages: 10 }]);
  const removeLib = (idx: number) => setLibraryItems((prev) => prev.filter((_, i) => i !== idx));

  const submit = async () => {
    if (!title.trim()) {
      toast.error("Informe o título.");
      return;
    }
    setSaving(true);
    try {
      const base: OnboardingStepDoc = {
        id: editing?.id ?? newId(),
        order: editing?.order ?? nextOrder,
        number: 0,
        title: title.trim(),
        subtitle: subtitle.trim(),
        icon: icon.trim() || "✨",
        type,
      };
      if (type === "video") {
        base.videoId = parseYoutubeId(videoInput) || undefined;
      } else if (type === "slides" || type === "completion") {
        base.embedUrl = embedInput ? smartEmbed(embedInput) : undefined;
        base.totalPages = totalPages ? Number(totalPages) : undefined;
      } else if (type === "library") {
        base.libraryItems = libraryItems
          .filter((it) => it.title.trim() && it.embedUrl.trim())
          .map((it) => ({
            id: it.id,
            title: it.title.trim(),
            embedUrl: smartEmbed(it.embedUrl.trim()),
            totalPages: Number(it.totalPages) || 10,
          }));
      }
      await upsertDoc(COLLECTIONS.onboarding, base);
      toast.success("Passo salvo.");
      onClose();
    } catch (e) {
      console.error(e);
      toast.error("Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar passo" : "Novo passo"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
            <div>
              <Label>Ícone</Label>
              <Input value={icon} onChange={(e) => setIcon(e.target.value)} maxLength={4} />
            </div>
            <div>
              <Label>Título</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Subtítulo</Label>
            <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
          <div>
            <Label>Tipo</Label>
            <Select value={type} onValueChange={(v) => setType(v as OnboardingStepType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TYPE_LABEL).map(([v, label]) => (
                  <SelectItem key={v} value={v}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {type === "video" && (
            <div>
              <Label>URL ou ID do YouTube</Label>
              <Input value={videoInput} onChange={(e) => setVideoInput(e.target.value)} />
            </div>
          )}

          {(type === "slides" || type === "completion") && (
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <div>
                <Label>URL Google Slides/Drive</Label>
                <Input value={embedInput} onChange={(e) => setEmbedInput(e.target.value)} />
              </div>
              <div>
                <Label>Páginas</Label>
                <Input type="number" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} />
              </div>
            </div>
          )}

          {type === "library" && (
            <div className="space-y-2">
              <Label>Documentos</Label>
              {libraryItems.map((it, idx) => (
                <div key={it.id} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1fr_90px_auto]">
                  <Input placeholder="Título" value={it.title} onChange={(e) => updateLib(idx, { title: e.target.value })} />
                  <Input placeholder="URL" value={it.embedUrl} onChange={(e) => updateLib(idx, { embedUrl: e.target.value })} />
                  <Input type="number" placeholder="Páginas" value={it.totalPages ?? 10} onChange={(e) => updateLib(idx, { totalPages: Number(e.target.value) || 0 })} />
                  <Button size="icon" variant="ghost" onClick={() => removeLib(idx)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={addLib}><Plus className="h-4 w-4" /> Adicionar documento</Button>
            </div>
          )}

          {(type === "welcome" || type === "documents-info") && (
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              Este tipo de passo não requer mídia — usa template fixo no app.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
