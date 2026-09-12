import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "@/hooks/use-toast";
import {
  createEmptyLesson,
  createEmptyModule,
  deleteContentModule,
  parseVideoSource,
  reorderModules,
  saveContentModule,
  seedDefaultsToFirestore,
  smartEmbed,
  subscribeContentModules,
  type Lesson,
  type LessonContentType,
  type LibraryDocument,
  type StoredModule,
} from "@/lib/content-store";

import { defaultModulesAsStored } from "@/lib/content-store";

export function TrailEditor() {
  const [modules, setModules] = useState<StoredModule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [hasFirestoreData, setHasFirestoreData] = useState(false);
  const [moduleToDelete, setModuleToDelete] = useState<StoredModule | null>(null);
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);

  useEffect(() => {
    const unsub = subscribeContentModules((list) => {
      if (list.length > 0) {
        setModules(list);
        setHasFirestoreData(true);
      } else {
        setModules(defaultModulesAsStored());
        setHasFirestoreData(false);
      }
      setIsLoading(false);
    });
    return unsub;
  }, []);

  const updateModule = (id: string, patch: Partial<StoredModule>) => {
    setModules((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const updateLesson = (moduleId: string, lessonId: string, patch: Partial<Lesson>) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id !== moduleId
          ? m
          : {
              ...m,
              lessons: m.lessons.map((l) => (l.id === lessonId ? { ...l, ...patch } : l)),
            },
      ),
    );
  };

  const handleSaveModule = async (module: StoredModule) => {
    setSavingId(module.id);
    try {
      await saveContentModule(module);
      toast({ title: "Módulo salvo" });
    } catch (err) {
      toast({
        title: "Erro ao salvar",
        description: err instanceof Error ? err.message : "Tente novamente.",
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteModule = async (module: StoredModule) => {
    try {
      await deleteContentModule(module.id);
      toast({ title: "Módulo excluído" });
    } catch (err) {
      toast({
        title: "Erro ao excluir",
        description: err instanceof Error ? err.message : "Tente novamente.",
      });
    } finally {
      setModuleToDelete(null);
    }
  };

  const handleAddModule = async () => {
    const newModule = createEmptyModule(modules.length);
    try {
      await saveContentModule(newModule);
      toast({ title: "Módulo criado" });
    } catch (err) {
      toast({
        title: "Erro ao criar",
        description: err instanceof Error ? err.message : "Tente novamente.",
      });
    }
  };

  const handleReorderModule = async (index: number, dir: -1 | 1) => {
    const newIndex = index + dir;
    if (newIndex < 0 || newIndex >= modules.length) return;
    const next = [...modules];
    [next[index], next[newIndex]] = [next[newIndex], next[index]];
    setModules(next.map((m, i) => ({ ...m, order: i })));
    try {
      await reorderModules(next);
    } catch (err) {
      toast({
        title: "Erro ao reordenar",
        description: err instanceof Error ? err.message : "Tente novamente.",
      });
    }
  };

  const handleAddLesson = (moduleId: string) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id !== moduleId ? m : { ...m, lessons: [...m.lessons, createEmptyLesson()] },
      ),
    );
  };

  const handleDeleteLesson = (moduleId: string, lessonId: string) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id !== moduleId
          ? m
          : { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) },
      ),
    );
  };

  const handleReorderLesson = (moduleId: string, index: number, dir: -1 | 1) => {
    setModules((prev) =>
      prev.map((m) => {
        if (m.id !== moduleId) return m;
        const newIndex = index + dir;
        if (newIndex < 0 || newIndex >= m.lessons.length) return m;
        const lessons = [...m.lessons];
        [lessons[index], lessons[newIndex]] = [lessons[newIndex], lessons[index]];
        return { ...m, lessons };
      }),
    );
  };

  const handleSeedDefaults = async () => {
    setIsSeeding(true);
    try {
      await seedDefaultsToFirestore();
      toast({ title: "Padrão restaurado" });
    } catch (err) {
      toast({
        title: "Erro",
        description: err instanceof Error ? err.message : "Tente novamente.",
      });
    } finally {
      setIsSeeding(false);
      setSeedConfirmOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Carregando trilhas…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-lg">Editor da Trilha de Conhecimento</p>
          <p className="text-sm text-muted-foreground">
            {hasFirestoreData
              ? "Conteúdo dinâmico salvo no Firestore."
              : "Mostrando conteúdo padrão. Salve um módulo para começar a editar."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setSeedConfirmOpen(true)} variant="outline" size="sm" disabled={isSeeding}>
            <RotateCcw className="h-4 w-4" />
            Restaurar padrão
          </Button>
          <Button onClick={handleAddModule} size="sm">
            <Plus className="h-4 w-4" />
            Novo módulo
          </Button>
        </div>
      </div>

      {modules.map((module, mIdx) => (
        <div key={module.id} className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-start gap-2">
            <div className="flex flex-col gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={mIdx === 0}
                onClick={() => handleReorderModule(mIdx, -1)}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={mIdx === modules.length - 1}
                onClick={() => handleReorderModule(mIdx, 1)}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="boarding-label">Título do módulo</label>
                  <Input
                    value={module.title}
                    onChange={(e) => updateModule(module.id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="boarding-label">ID (slug)</label>
                  <Input value={module.id} disabled />
                </div>
              </div>
              <div>
                <label className="boarding-label">Resumo</label>
                <Textarea
                  rows={2}
                  value={module.summary}
                  onChange={(e) => updateModule(module.id, { summary: e.target.value })}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-display text-base">Aulas ({module.lessons.length})</p>
                  <Button size="sm" variant="outline" onClick={() => handleAddLesson(module.id)}>
                    <Plus className="h-4 w-4" />
                    Nova aula
                  </Button>
                </div>

                {module.lessons.map((lesson, lIdx) => (
                  <LessonEditor
                    key={lesson.id}
                    lesson={lesson}
                    index={lIdx}
                    total={module.lessons.length}
                    onChange={(patch) => updateLesson(module.id, lesson.id, patch)}
                    onDelete={() => handleDeleteLesson(module.id, lesson.id)}
                    onMove={(dir) => handleReorderLesson(module.id, lIdx, dir)}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Button
                  size="sm"
                  onClick={() => handleSaveModule(module)}
                  disabled={savingId === module.id}
                >
                  {savingId === module.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Salvar módulo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setModuleToDelete(module)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Excluir módulo
                </Button>
              </div>
            </div>
          </div>
        </div>
      ))}

      <AlertDialog open={!!moduleToDelete} onOpenChange={(open) => !open && setModuleToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir módulo?</AlertDialogTitle>
            <AlertDialogDescription>
              {moduleToDelete && `O módulo "${moduleToDelete.title}" e todas as suas aulas serão excluídos. Esta ação é permanente.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => moduleToDelete && void handleDeleteModule(moduleToDelete)}>
              Excluir módulo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={seedConfirmOpen} onOpenChange={setSeedConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurar módulos padrão?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso sobrescreve qualquer módulo salvo que tenha o mesmo ID dos módulos padrão.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={isSeeding} onClick={() => void handleSeedDefaults()}>
              Restaurar padrão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type LessonEditorProps = {
  lesson: Lesson;
  index: number;
  total: number;
  onChange: (patch: Partial<Lesson>) => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
};

function LessonEditor({ lesson, index, total, onChange, onDelete, onMove }: LessonEditorProps) {
  const contentType: LessonContentType = lesson.contentType ?? "video";

  const updateLibraryDoc = (docId: string, patch: Partial<LibraryDocument>) => {
    onChange({
      libraryDocuments: (lesson.libraryDocuments ?? []).map((d) =>
        d.id === docId ? { ...d, ...patch } : d,
      ),
    });
  };

  const addLibraryDoc = () => {
    const doc: LibraryDocument = {
      id: `doc-${Date.now().toString(36)}`,
      title: "Novo documento",
      embedUrl: "",
      totalPages: 10,
    };
    onChange({ libraryDocuments: [...(lesson.libraryDocuments ?? []), doc] });
  };

  const removeLibraryDoc = (docId: string) => {
    onChange({
      libraryDocuments: (lesson.libraryDocuments ?? []).filter((d) => d.id !== docId),
    });
  };

  return (
    <div className="rounded-lg border border-border/70 bg-background/40 p-4">
      <div className="flex items-start gap-2">
        <div className="flex flex-col gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp className="h-3 w-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown className="h-3 w-3" />
          </Button>
        </div>

        <div className="flex-1 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_140px_140px]">
            <div>
              <label className="boarding-label">Título da aula</label>
              <Input value={lesson.title} onChange={(e) => onChange({ title: e.target.value })} />
            </div>
            <div>
              <label className="boarding-label">Duração</label>
              <Input
                value={lesson.duration}
                onChange={(e) => onChange({ duration: e.target.value })}
                placeholder="08:32"
              />
            </div>
            <div>
              <label className="boarding-label">Tipo</label>
              <Select
                value={contentType}
                onValueChange={(v) => onChange({ contentType: v as LessonContentType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Vídeo (YouTube)</SelectItem>
                  <SelectItem value="slides">Slides / PDF</SelectItem>
                  <SelectItem value="library">Biblioteca</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="boarding-label">Descrição</label>
            <Textarea
              rows={2}
              value={lesson.description}
              onChange={(e) => onChange({ description: e.target.value })}
            />
          </div>

          {contentType === "video" && (
            <div className="space-y-3">
              <div>
                <label className="boarding-label">Vídeo (YouTube ou Google Drive)</label>
                <Input
                  value={lesson.videoEmbedUrl || lesson.videoId || ""}
                  onChange={(e) => {
                    const parsed = parseVideoSource(e.target.value);
                    onChange(parsed);
                  }}
                  placeholder="https://youtu.be/... ou https://drive.google.com/file/d/..."
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Aceita links do YouTube (URL ou ID) e arquivos do Google Drive.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="boarding-label">Material (título exibido)</label>
                  <Input
                    value={lesson.material}
                    onChange={(e) => onChange({ material: e.target.value })}
                    placeholder="Ex: Guia de Fundamentos"
                  />
                </div>
                <div>
                  <label className="boarding-label">Link do material (Google Drive)</label>
                  <Input
                    value={lesson.materialUrl ?? ""}
                    onChange={(e) => onChange({ materialUrl: smartEmbed(e.target.value) })}
                    placeholder="https://drive.google.com/file/d/..."
                  />
                </div>
              </div>
            </div>
          )}


          {contentType === "slides" && (
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <div>
                <label className="boarding-label">URL Slides/Drive</label>
                <Input
                  value={lesson.embedUrl ?? ""}
                  onChange={(e) => onChange({ embedUrl: smartEmbed(e.target.value) })}
                  placeholder="https://docs.google.com/presentation/..."
                />
              </div>
              <div>
                <label className="boarding-label">Páginas</label>
                <Input
                  type="number"
                  min={1}
                  value={lesson.totalPages ?? 15}
                  onChange={(e) =>
                    onChange({ totalPages: Math.max(1, Number(e.target.value) || 1) })
                  }
                />
              </div>
            </div>
          )}

          {contentType === "library" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">
                  Documentos ({(lesson.libraryDocuments ?? []).length})
                </p>
                <Button size="sm" variant="outline" onClick={addLibraryDoc}>
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar documento
                </Button>
              </div>
              {(lesson.libraryDocuments ?? []).map((doc) => (
                <div key={doc.id} className="rounded-md border border-border/60 bg-background/60 p-3">
                  <div className="grid gap-2 sm:grid-cols-[1fr_1fr_100px_auto]">
                    <Input
                      placeholder="Título"
                      value={doc.title}
                      onChange={(e) => updateLibraryDoc(doc.id, { title: e.target.value })}
                    />
                    <Input
                      placeholder="URL"
                      value={doc.embedUrl}
                      onChange={(e) =>
                        updateLibraryDoc(doc.id, { embedUrl: smartEmbed(e.target.value) })
                      }
                    />
                    <Input
                      type="number"
                      min={1}
                      placeholder="Páginas"
                      value={doc.totalPages}
                      onChange={(e) =>
                        updateLibraryDoc(doc.id, {
                          totalPages: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => removeLibraryDoc(doc.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="h-4 w-4" />
              Remover aula
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
