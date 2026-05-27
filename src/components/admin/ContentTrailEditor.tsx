import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, RotateCcw } from "lucide-react";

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { collection, getDocs } from "firebase/firestore";

import {
  COLLECTIONS,
  bulkSeed,
  parseYoutubeId,
  removeDoc,
  reorderDocs,
  smartEmbed,
  upsertDoc,
} from "@/lib/content-store";
import { firebaseDb } from "@/lib/firebase";
import {
  useContentModules,
  type LessonDoc,
  type ModuleDoc,
} from "@/hooks/useContentModules";
import { SortableList } from "./SortableList";
import { modules as DEFAULT_MODULES } from "@/components/gondwana/gondwana-data";

const newId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

export function ContentTrailEditor() {
  const { modules, isLoading } = useContentModules();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [moduleDialog, setModuleDialog] = useState<{ open: boolean; editing?: ModuleDoc }>({ open: false });
  const [lessonDialog, setLessonDialog] = useState<{ open: boolean; moduleId: string; editing?: LessonDoc } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: "module" | "lesson"; id: string; label: string } | null>(null);

  const moduleDocs: ModuleDoc[] = useMemo(
    () =>
      modules.map((m, index) => ({
        id: m.id,
        order: index,
        title: m.title,
        summary: m.summary,
      })),
    [modules],
  );

  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleSeed = async () => {
    if (!confirm("Isso vai recarregar o conteúdo padrão de fábrica para os módulos da Trilha. Conteúdo personalizado vai ser sobrescrito. Continuar?")) return;
    try {
      const moduleSeed: ModuleDoc[] = DEFAULT_MODULES.map((m, i) => ({ id: m.id, order: i, title: m.title, summary: m.summary }));
      const lessonSeed: LessonDoc[] = DEFAULT_MODULES.flatMap((m) =>
        m.lessons.map((l, i) => ({
          id: l.id,
          order: i,
          moduleId: m.id,
          title: l.title,
          description: l.description,
          material: l.material,
          duration: l.duration,
          contentType: l.contentType,
          embedUrl: l.embedUrl,
          totalPages: l.totalPages,
          libraryDocuments: l.libraryDocuments,
        })),
      );
      await bulkSeed(COLLECTIONS.modules, moduleSeed);
      await bulkSeed(COLLECTIONS.lessons, lessonSeed);
      toast.success("Conteúdo padrão restaurado.");
    } catch (e) {
      console.error(e);
      toast.error("Falha ao restaurar conteúdo padrão.");
    }
  };

  const handleReorderModules = async (orderedIds: string[]) => {
    try {
      await reorderDocs(COLLECTIONS.modules, orderedIds);
    } catch {
      toast.error("Falha ao reordenar módulos.");
    }
  };

  const handleReorderLessons = async (moduleId: string, orderedIds: string[]) => {
    try {
      await reorderDocs(COLLECTIONS.lessons, orderedIds);
    } catch {
      toast.error("Falha ao reordenar aulas.");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.kind === "module") {
        const snap = await getDocs(collection(firebaseDb, COLLECTIONS.lessons));
        await Promise.all(
          snap.docs
            .filter((d) => (d.data() as LessonDoc).moduleId === confirmDelete.id)
            .map((d) => removeDoc(COLLECTIONS.lessons, d.id)),
        );
        await removeDoc(COLLECTIONS.modules, confirmDelete.id);
      } else {
        await removeDoc(COLLECTIONS.lessons, confirmDelete.id);
      }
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
          <h2 className="font-display text-xl text-foreground">Trilha de Conhecimento</h2>
          <p className="text-sm text-muted-foreground">Arraste para reordenar. Clique em um módulo para ver suas aulas.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleSeed}>
            <RotateCcw className="h-4 w-4" />
            Restaurar padrão
          </Button>
          <Button size="sm" onClick={() => setModuleDialog({ open: true })}>
            <Plus className="h-4 w-4" />
            Novo módulo
          </Button>
        </div>
      </div>

      <SortableList
        items={moduleDocs}
        onReorder={handleReorderModules}
        renderItem={(m) => {
          const isOpen = !!expanded[m.id];
          const lessons = modules.find((x) => x.id === m.id)?.lessons ?? [];
          return (
            <div>
              <div className="flex items-start justify-between gap-2 px-2">
                <button type="button" onClick={() => toggle(m.id)} className="flex flex-1 items-start gap-2 text-left">
                  {isOpen ? <ChevronDown className="mt-1 h-4 w-4 shrink-0" /> : <ChevronRight className="mt-1 h-4 w-4 shrink-0" />}
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{m.title}</p>
                    <p className="text-xs text-muted-foreground">{m.summary}</p>
                    <p className="text-xs text-muted-foreground">{lessons.length} aula(s)</p>
                  </div>
                </button>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" onClick={() => setModuleDialog({ open: true, editing: m })}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setConfirmDelete({ kind: "module", id: m.id, label: m.title })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {isOpen && (
                <div className="mt-3 space-y-2 border-t border-border pt-3">
                  <div className="flex justify-end">
                    <Button size="sm" variant="outline" onClick={() => setLessonDialog({ open: true, moduleId: m.id })}>
                      <Plus className="h-4 w-4" />
                      Nova aula
                    </Button>
                  </div>
                  {lessons.length === 0 ? (
                    <p className="px-2 py-4 text-center text-sm text-muted-foreground">Sem aulas ainda.</p>
                  ) : (
                    <SortableList
                      items={lessons.map((l, idx) => ({ id: l.id, order: idx, moduleId: m.id, title: l.title, description: l.description, material: l.material, duration: l.duration, contentType: l.contentType, embedUrl: l.embedUrl, totalPages: l.totalPages, libraryDocuments: l.libraryDocuments } as LessonDoc))}
                      onReorder={(ids) => handleReorderLessons(m.id, ids)}
                      renderItem={(l) => (
                        <div className="flex items-start justify-between gap-2 px-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-foreground">{l.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {(l.contentType ?? "video")} · {l.duration || "—"}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" onClick={() => setLessonDialog({ open: true, moduleId: m.id, editing: l })}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setConfirmDelete({ kind: "lesson", id: l.id, label: l.title })}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    />
                  )}
                </div>
              )}
            </div>
          );
        }}
      />

      {moduleDialog.open && (
        <ModuleFormDialog
          editing={moduleDialog.editing}
          nextOrder={moduleDocs.length}
          onClose={() => setModuleDialog({ open: false })}
        />
      )}

      {lessonDialog?.open && (
        <LessonFormDialog
          moduleId={lessonDialog.moduleId}
          editing={lessonDialog.editing}
          nextOrder={modules.find((m) => m.id === lessonDialog.moduleId)?.lessons.length ?? 0}
          onClose={() => setLessonDialog(null)}
        />
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {confirmDelete?.kind === "module" ? "módulo" : "aula"}?</AlertDialogTitle>
            <AlertDialogDescription>
              "{confirmDelete?.label}" será removido permanentemente.
              {confirmDelete?.kind === "module" ? " Todas as aulas do módulo também serão removidas." : ""}
            </AlertDialogDescription>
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

function ModuleFormDialog({
  editing,
  nextOrder,
  onClose,
}: {
  editing?: ModuleDoc;
  nextOrder: number;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [summary, setSummary] = useState(editing?.summary ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim()) {
      toast.error("Informe o título do módulo.");
      return;
    }
    setSaving(true);
    try {
      await upsertDoc(COLLECTIONS.modules, {
        id: editing?.id ?? newId(),
        order: editing?.order ?? nextOrder,
        title: title.trim(),
        summary: summary.trim(),
      } satisfies ModuleDoc);
      toast.success("Módulo salvo.");
      onClose();
    } catch {
      toast.error("Falha ao salvar módulo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Editar módulo" : "Novo módulo"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Título</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label>Resumo</Label>
            <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} />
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

function LessonFormDialog({
  moduleId,
  editing,
  nextOrder,
  onClose,
}: {
  moduleId: string;
  editing?: LessonDoc;
  nextOrder: number;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [duration, setDuration] = useState(editing?.duration ?? "");
  const [material, setMaterial] = useState(editing?.material ?? "");
  const [contentType, setContentType] = useState<"video" | "slides" | "library">(editing?.contentType ?? "video");
  const [videoInput, setVideoInput] = useState(editing?.embedUrl ?? "");
  const [embedInput, setEmbedInput] = useState(editing?.embedUrl ?? "");
  const [totalPages, setTotalPages] = useState<string>(editing?.totalPages?.toString() ?? "");
  const [libraryItems, setLibraryItems] = useState(
    editing?.libraryDocuments ?? [{ id: newId(), title: "", embedUrl: "", totalPages: 10 }],
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editing?.contentType === "video") {
      // try to reconstruct from embedUrl if was youtube
      const m = editing.embedUrl?.match(/embed\/([a-zA-Z0-9_-]{11})/);
      if (m) setVideoInput(m[1]);
    }
  }, [editing]);

  const updateLibItem = (idx: number, patch: Partial<{ title: string; embedUrl: string; totalPages: number }>) => {
    setLibraryItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };
  const addLibItem = () => setLibraryItems((prev) => [...prev, { id: newId(), title: "", embedUrl: "", totalPages: 10 }]);
  const removeLibItem = (idx: number) => setLibraryItems((prev) => prev.filter((_, i) => i !== idx));

  const submit = async () => {
    if (!title.trim()) {
      toast.error("Informe o título.");
      return;
    }
    setSaving(true);
    try {
      const base: LessonDoc = {
        id: editing?.id ?? newId(),
        order: editing?.order ?? nextOrder,
        moduleId,
        title: title.trim(),
        description: description.trim(),
        material: material.trim(),
        duration: duration.trim(),
        contentType,
      };
      if (contentType === "video") {
        const id = parseYoutubeId(videoInput);
        base.embedUrl = id ? `https://www.youtube.com/embed/${id}` : undefined;
      } else if (contentType === "slides") {
        base.embedUrl = embedInput ? smartEmbed(embedInput) : undefined;
        base.totalPages = totalPages ? Number(totalPages) : undefined;
      } else if (contentType === "library") {
        base.libraryDocuments = libraryItems
          .filter((it) => it.title.trim() && it.embedUrl.trim())
          .map((it) => ({
            id: it.id,
            title: it.title.trim(),
            embedUrl: smartEmbed(it.embedUrl.trim()),
            totalPages: Number(it.totalPages) || 10,
          }));
      }
      await upsertDoc(COLLECTIONS.lessons, base);
      toast.success("Aula salva.");
      onClose();
    } catch (e) {
      console.error(e);
      toast.error("Falha ao salvar aula.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar aula" : "Nova aula"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Título</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label>Duração</Label>
              <Input value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="08:32" />
            </div>
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Material (nome do arquivo)</Label>
              <Input value={material} onChange={(e) => setMaterial(e.target.value)} placeholder="documento.pdf" />
            </div>
            <div>
              <Label>Tipo de conteúdo</Label>
              <Select value={contentType} onValueChange={(v) => setContentType(v as typeof contentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Vídeo YouTube</SelectItem>
                  <SelectItem value="slides">Slides/PDF</SelectItem>
                  <SelectItem value="library">Biblioteca (vários documentos)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {contentType === "video" && (
            <div>
              <Label>URL ou ID do YouTube</Label>
              <Input value={videoInput} onChange={(e) => setVideoInput(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
            </div>
          )}

          {contentType === "slides" && (
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <div>
                <Label>URL Google Slides ou Drive</Label>
                <Input value={embedInput} onChange={(e) => setEmbedInput(e.target.value)} />
              </div>
              <div>
                <Label>Total de páginas</Label>
                <Input type="number" value={totalPages} onChange={(e) => setTotalPages(e.target.value)} />
              </div>
            </div>
          )}

          {contentType === "library" && (
            <div className="space-y-2">
              <Label>Documentos da biblioteca</Label>
              {libraryItems.map((it, idx) => (
                <div key={it.id} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1fr_90px_auto]">
                  <Input placeholder="Título" value={it.title} onChange={(e) => updateLibItem(idx, { title: e.target.value })} />
                  <Input placeholder="URL Slides/Drive" value={it.embedUrl} onChange={(e) => updateLibItem(idx, { embedUrl: e.target.value })} />
                  <Input type="number" placeholder="Páginas" value={it.totalPages} onChange={(e) => updateLibItem(idx, { totalPages: Number(e.target.value) || 0 })} />
                  <Button size="icon" variant="ghost" onClick={() => removeLibItem(idx)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={addLibItem}><Plus className="h-4 w-4" /> Adicionar documento</Button>
            </div>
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
