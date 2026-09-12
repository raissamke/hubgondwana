import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderPlus,
  Lock,
  MoreVertical,
  Move,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";

import { HubNavbar } from "@/components/hub/HubNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  folderId: string | null;
  restrito: boolean;
};

type PdfFolder = {
  id: string;
  nome: string;
  parentId: string | null;
  restrito: boolean;
};

const ROOT = "__root__";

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

const folderSchema = z
  .string()
  .trim()
  .min(1, "Informe o nome da pasta")
  .max(80, "Máximo 80 caracteres");

export default function PdfLibrary() {
  const { user, isAdmin, isGestor } = useAuth();
  const canSeeRestricted = isAdmin || isGestor;

  const [items, setItems] = useState<PdfItem[]>([]);
  const [folders, setFolders] = useState<PdfFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  // file form
  const [openForm, setOpenForm] = useState(false);
  const [nome, setNome] = useState("");
  const [linkDrive, setLinkDrive] = useState("");
  const [fileRestrito, setFileRestrito] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<PdfItem | null>(null);

  // folder form
  const [folderDialog, setFolderDialog] = useState<{ mode: "create" | "rename"; folder?: PdfFolder } | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderRestrito, setFolderRestrito] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<PdfFolder | null>(null);

  // move dialog
  const [moveTarget, setMoveTarget] = useState<PdfItem | null>(null);
  const [moveFolderId, setMoveFolderId] = useState<string>(ROOT);

  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);

  useEffect(() => {
    // Quem não é admin/gestor nunca deveria ver, nem no navegador, os itens
    // marcados como restritos — antes disso era filtrado só na renderização,
    // depois de baixar a coleção inteira. A restrição por pasta-mãe ainda
    // depende das regras de segurança do Firestore (o cliente não consegue
    // garantir sozinho a herança de restrição de uma subpasta).
    const filesQuery = canSeeRestricted
      ? query(collection(firebaseDb, "pdfLibrary"), orderBy("createdAt", "desc"))
      : query(
          collection(firebaseDb, "pdfLibrary"),
          where("restrito", "==", false),
          orderBy("createdAt", "desc"),
        );

    const unsubFiles = onSnapshot(
      filesQuery,
      (snap) => {
        setItems(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              nome: String(data.nome ?? ""),
              linkDrive: String(data.linkDrive ?? ""),
              createdByName: typeof data.createdByName === "string" ? data.createdByName : null,
              folderId: typeof data.folderId === "string" ? data.folderId : null,
              restrito: data.restrito === true,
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

    const foldersQuery = canSeeRestricted
      ? collection(firebaseDb, "pdfFolders")
      : query(collection(firebaseDb, "pdfFolders"), where("restrito", "==", false));

    const unsubFolders = onSnapshot(
      foldersQuery,
      (snap) => {
        setFolders(
          snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                nome: String(data.nome ?? ""),
                parentId: typeof data.parentId === "string" ? data.parentId : null,
                restrito: data.restrito === true,
              };
            })
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
        );
      },
      (err) => console.error("[pdfFolders] snapshot", err),
    );

    return () => {
      unsubFiles();
      unsubFolders();
    };
  }, [canSeeRestricted]);

  const folderById = useMemo(
    () => new Map(folders.map((f) => [f.id, f])),
    [folders],
  );

  /** Uma pasta é visível se ela e sua pasta-mãe não forem restritas (ou o usuário for liderança). */
  const isFolderVisible = (folder: PdfFolder): boolean => {
    if (canSeeRestricted) return true;
    if (folder.restrito) return false;
    const parent = folder.parentId ? folderById.get(folder.parentId) : null;
    return !parent || !parent.restrito;
  };

  const visibleFolders = useMemo(
    () => folders.filter(isFolderVisible),
    [folders, canSeeRestricted, folderById],
  );

  const visibleItems = useMemo(
    () =>
      items.filter((item) => {
        if (canSeeRestricted) return true;
        if (item.restrito) return false;
        if (!item.folderId) return true;
        const folder = folderById.get(item.folderId);
        // arquivo em pasta inexistente continua visível na raiz
        if (!folder) return true;
        return isFolderVisible(folder);
      }),
    [items, canSeeRestricted, folderById],
  );

  // pasta atual pode ter sido excluída/ocultada
  useEffect(() => {
    if (currentFolderId && !visibleFolders.some((f) => f.id === currentFolderId)) {
      setCurrentFolderId(null);
    }
  }, [currentFolderId, visibleFolders]);

  const currentFolder = currentFolderId ? folderById.get(currentFolderId) ?? null : null;
  const breadcrumb: PdfFolder[] = currentFolder
    ? currentFolder.parentId && folderById.get(currentFolder.parentId)
      ? [folderById.get(currentFolder.parentId)!, currentFolder]
      : [currentFolder]
    : [];

  const childFolders = visibleFolders.filter((f) => (f.parentId ?? null) === currentFolderId);
  const childFiles = visibleItems.filter((item) => {
    const folderId = item.folderId && folderById.has(item.folderId) ? item.folderId : null;
    return folderId === currentFolderId;
  });

  const canAddSubfolder = !currentFolder || currentFolder.parentId === null;

  const moveOptions = useMemo(() => {
    const options: { id: string; label: string }[] = [{ id: ROOT, label: "Raiz" }];
    visibleFolders
      .filter((f) => f.parentId === null)
      .forEach((parent) => {
        options.push({ id: parent.id, label: parent.nome });
        visibleFolders
          .filter((f) => f.parentId === parent.id)
          .forEach((child) => options.push({ id: child.id, label: `${parent.nome} / ${child.nome}` }));
      });
    return options;
  }, [visibleFolders]);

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
        folderId: currentFolderId,
        restrito: fileRestrito,
        createdAt: serverTimestamp(),
        createdBy: user.uid,
        createdByName: user.displayName ?? user.email ?? null,
      });
      toast.success("PDF adicionado");
      setNome("");
      setLinkDrive("");
      setFileRestrito(false);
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

  async function saveFolder() {
    const parsed = folderSchema.safeParse(folderName);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setSaving(true);
    try {
      if (folderDialog?.mode === "rename" && folderDialog.folder) {
        await updateDoc(doc(firebaseDb, "pdfFolders", folderDialog.folder.id), {
          nome: parsed.data,
          restrito: folderRestrito,
          updatedAt: serverTimestamp(),
        });
        toast.success("Pasta atualizada");
      } else {
        await addDoc(collection(firebaseDb, "pdfFolders"), {
          nome: parsed.data,
          parentId: currentFolderId,
          restrito: folderRestrito,
          createdAt: serverTimestamp(),
          createdBy: user?.uid ?? null,
        });
        toast.success("Pasta criada");
      }
      setFolderDialog(null);
      setFolderName("");
      setFolderRestrito(false);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar pasta", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }

  /** Exclui a pasta movendo todo o conteúdo (arquivos e subpastas) para a raiz. */
  async function confirmFolderDelete() {
    if (!folderToDelete) return;
    const target = folderToDelete;
    try {
      const subfolderIds = folders.filter((f) => f.parentId === target.id).map((f) => f.id);
      const affectedIds = new Set([target.id, ...subfolderIds]);
      const batch = writeBatch(firebaseDb);

      items
        .filter((item) => item.folderId && affectedIds.has(item.folderId))
        .forEach((item) => batch.update(doc(firebaseDb, "pdfLibrary", item.id), { folderId: null }));

      subfolderIds.forEach((id) =>
        batch.update(doc(firebaseDb, "pdfFolders", id), { parentId: null }),
      );

      batch.delete(doc(firebaseDb, "pdfFolders", target.id));
      await batch.commit();

      if (currentFolderId === target.id) setCurrentFolderId(null);
      toast.success("Pasta excluída", { description: "O conteúdo foi movido para a raiz." });
    } catch (err) {
      console.error(err);
      toast.error("Erro ao excluir pasta", {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setFolderToDelete(null);
    }
  }

  async function moveFile(itemId: string, folderId: string | null) {
    try {
      await updateDoc(doc(firebaseDb, "pdfLibrary", itemId), { folderId });
      toast.success("Arquivo movido");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao mover", {
        description: err instanceof Error ? err.message : undefined,
      });
    }
  }

  const handleDropOn = (folderId: string | null) => (event: React.DragEvent) => {
    event.preventDefault();
    setDragOverFolder(null);
    const itemId = event.dataTransfer.getData("text/plain");
    if (!itemId || !isAdmin) return;
    const item = items.find((i) => i.id === itemId);
    if (!item || item.folderId === folderId) return;
    void moveFile(itemId, folderId);
  };

  const allowDrop = (key: string) => (event: React.DragEvent) => {
    if (!isAdmin) return;
    event.preventDefault();
    setDragOverFolder(key);
  };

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
            <div className="flex flex-wrap gap-2">
              {canAddSubfolder && (
                <Button variant="outline" onClick={() => {
                  setFolderName("");
                  setFolderRestrito(false);
                  setFolderDialog({ mode: "create" });
                }}>
                  <FolderPlus className="h-4 w-4" />
                  Nova pasta
                </Button>
              )}
              <Button onClick={() => setOpenForm(true)}>
                <Plus className="h-4 w-4" />
                Adicionar PDF
              </Button>
            </div>
          )}
        </div>

        {/* Trilha de navegação */}
        <nav aria-label="Trilha de navegação" className="flex flex-wrap items-center gap-1 text-sm">
          <button
            type="button"
            onClick={() => setCurrentFolderId(null)}
            onDragOver={allowDrop(ROOT)}
            onDragLeave={() => setDragOverFolder(null)}
            onDrop={handleDropOn(null)}
            className={`rounded-md px-2 py-1 transition-colors ${
              dragOverFolder === ROOT ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Biblioteca
          </button>
          {breadcrumb.map((folder, index) => (
            <span key={folder.id} className="flex items-center gap-1">
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
              <button
                type="button"
                onClick={() => setCurrentFolderId(folder.id)}
                onDragOver={allowDrop(folder.id)}
                onDragLeave={() => setDragOverFolder(null)}
                onDrop={handleDropOn(folder.id)}
                className={`rounded-md px-2 py-1 transition-colors ${
                  dragOverFolder === folder.id
                    ? "bg-primary/15 text-primary"
                    : index === breadcrumb.length - 1
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {folder.nome}
              </button>
            </span>
          ))}
        </nav>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : childFolders.length === 0 && childFiles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
            <p className="text-muted-foreground">
              Nada por aqui{isAdmin ? " — adicione uma pasta ou um PDF." : "."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {childFolders.map((folder) => (
              <div
                key={folder.id}
                onDragOver={allowDrop(folder.id)}
                onDragLeave={() => setDragOverFolder(null)}
                onDrop={handleDropOn(folder.id)}
                className={`flex items-start justify-between gap-2 rounded-xl border bg-card p-5 shadow-sm transition-all ${
                  dragOverFolder === folder.id
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border hover:shadow-md"
                }`}
              >
                <button
                  type="button"
                  className="flex flex-1 items-start gap-3 text-left"
                  onClick={() => setCurrentFolderId(folder.id)}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Folder className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-base font-semibold text-foreground line-clamp-2">
                      {folder.nome}
                    </span>
                    {folder.restrito && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Lock className="h-3 w-3" /> Somente lideranças
                      </span>
                    )}
                  </span>
                </button>
                {isAdmin && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" aria-label="Ações da pasta">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setFolderName(folder.nome);
                          setFolderRestrito(folder.restrito);
                          setFolderDialog({ mode: "rename", folder });
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                        Renomear
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setFolderToDelete(folder)}>
                        <Trash2 className="h-4 w-4" />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}

            {childFiles.map((item) => (
              <div
                key={item.id}
                draggable={isAdmin}
                onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-foreground line-clamp-2">
                      {item.nome}
                    </h3>
                    {item.restrito && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Lock className="h-3 w-3" /> Somente lideranças
                      </span>
                    )}
                    {item.createdByName && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Enviado por {item.createdByName}
                      </p>
                    )}
                  </div>
                  {isAdmin && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" aria-label="Ações do arquivo">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setMoveFolderId(item.folderId ?? ROOT);
                            setMoveTarget(item);
                          }}
                        >
                          <Move className="h-4 w-4" />
                          Mover para...
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            void updateDoc(doc(firebaseDb, "pdfLibrary", item.id), {
                              restrito: !item.restrito,
                            })
                          }
                        >
                          <Lock className="h-4 w-4" />
                          {item.restrito ? "Tornar público" : "Somente lideranças"}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setToDelete(item)}>
                          <Trash2 className="h-4 w-4" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                <div className="mt-4">
                  <Button asChild className="w-full" size="sm">
                    <a href={item.linkDrive} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      Abrir
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {isAdmin && (
          <p className="text-xs text-muted-foreground">
            Dica: arraste um arquivo sobre uma pasta para movê-lo, ou use o menu de ações do card no celular.
          </p>
        )}
      </main>

      <Dialog open={openForm} onOpenChange={setOpenForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar PDF</DialogTitle>
            <DialogDescription>
              Cole o link público (ou compartilhado) do arquivo no Google Drive.
              {currentFolder ? ` Será salvo na pasta "${currentFolder.nome}".` : " Será salvo na raiz."}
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
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label htmlFor="restrito-file" className="text-sm font-normal">
                Visível apenas para lideranças
              </Label>
              <Switch id="restrito-file" checked={fileRestrito} onCheckedChange={setFileRestrito} />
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

      <Dialog open={!!folderDialog} onOpenChange={(open) => !open && setFolderDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {folderDialog?.mode === "rename" ? "Renomear pasta" : "Nova pasta"}
            </DialogTitle>
            <DialogDescription>
              {folderDialog?.mode === "rename"
                ? "Atualize o nome e a visibilidade da pasta."
                : currentFolder
                  ? `Subpasta de "${currentFolder.nome}".`
                  : "A pasta será criada na raiz da biblioteca."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="folder-name">Nome da pasta</Label>
              <Input
                id="folder-name"
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                maxLength={80}
                placeholder="Ex.: Políticas Internas"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label htmlFor="restrito-folder" className="text-sm font-normal">
                Visível apenas para lideranças
              </Label>
              <Switch
                id="restrito-folder"
                checked={folderRestrito}
                onCheckedChange={setFolderRestrito}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFolderDialog(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={saveFolder} disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!moveTarget} onOpenChange={(open) => !open && setMoveTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mover arquivo</DialogTitle>
            <DialogDescription>
              Escolha a pasta de destino para "{moveTarget?.nome}".
            </DialogDescription>
          </DialogHeader>
          <Select value={moveFolderId} onValueChange={setMoveFolderId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a pasta" />
            </SelectTrigger>
            <SelectContent>
              {moveOptions.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveTarget(null)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                if (!moveTarget) return;
                await moveFile(moveTarget.id, moveFolderId === ROOT ? null : moveFolderId);
                setMoveTarget(null);
              }}
            >
              Mover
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

      <AlertDialog open={!!folderToDelete} onOpenChange={(open) => !open && setFolderToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir pasta?</AlertDialogTitle>
            <AlertDialogDescription>
              Os arquivos e subpastas não serão apagados: todo o conteúdo de "{folderToDelete?.nome}"
              será movido para a raiz da biblioteca.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmFolderDelete}>Excluir pasta</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
