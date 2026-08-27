import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  ArrowLeft,
  ClipboardList,
  ExternalLink,
  Link as LinkIcon,
  MessageSquare,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import { toast } from "@/hooks/use-toast";
import {
  formatCycleRange,
  isValidUrl,

  META_STATUS_BADGE,
  META_STATUS_LABEL,
  type Meta,
  type MetaStatus,
  type Pdi,
} from "@/lib/pdi";

type ColaboradorInfo = {
  id: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
};

export default function PdiDetail() {
  const { userId } = useParams<{ userId: string }>();
  const { user, profile, isAdmin, isGestor, subordinateIds, isLoading } = useAuth();
  const [colaborador, setColaborador] = useState<ColaboradorInfo | null>(null);
  const [pdis, setPdis] = useState<Pdi[]>([]);
  const [metasByPdi, setMetasByPdi] = useState<Record<string, Meta[]>>({});
  const [fetching, setFetching] = useState(true);

  // criar PDI
  const [newPdiOpen, setNewPdiOpen] = useState(false);
  const [newPdiTitulo, setNewPdiTitulo] = useState("");
  const [newPdiDescricao, setNewPdiDescricao] = useState("");
  const [newPdiCicloInicio, setNewPdiCicloInicio] = useState("");
  const [newPdiCicloFim, setNewPdiCicloFim] = useState("");
  const [savingPdi, setSavingPdi] = useState(false);


  const isSelf = !!user && user.uid === userId;
  const isSubordinate = !!userId && subordinateIds.includes(userId);
  const canManageFull = isAdmin || (isGestor && isSubordinate);
  const hasAccess = isSelf || canManageFull;

  useEffect(() => {
    if (!userId || !hasAccess) return;
    void getDoc(doc(firebaseDb, "users", userId)).then((snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setColaborador({
          id: snap.id,
          name: typeof data.name === "string" ? data.name : undefined,
          email: typeof data.email === "string" ? data.email : undefined,
          avatarUrl: typeof data.avatarUrl === "string" ? data.avatarUrl : undefined,
        });
      }
    });
  }, [userId, hasAccess]);

  useEffect(() => {
    if (!userId || !hasAccess) return;
    setFetching(true);
    const q = query(
      collection(firebaseDb, "pdis"),
      where("userId", "==", userId),
    );
    const unsub = onSnapshot(q, (snap) => {
      const list: Pdi[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: data.userId ?? userId,
          titulo: typeof data.titulo === "string" ? data.titulo : "",
          descricao: typeof data.descricao === "string" ? data.descricao : "",
          comentariosColaborador:
            typeof data.comentariosColaborador === "string" ? data.comentariosColaborador : "",
          cicloInicio: typeof data.cicloInicio === "string" ? data.cicloInicio : null,
          cicloFim: typeof data.cicloFim === "string" ? data.cicloFim : null,
          createdBy: typeof data.createdBy === "string" ? data.createdBy : "",
          createdByName: typeof data.createdByName === "string" ? data.createdByName : null,
          createdAt: data.createdAt ?? null,
        };
      });
      list.sort(
        (a, b) =>
          (b.cicloInicio ?? "").localeCompare(a.cicloInicio ?? "") ||
          (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0),
      );

      setPdis(list);
      setFetching(false);
    });
    return unsub;
  }, [userId, hasAccess]);

  // Subscribe to metas for each PDI
  useEffect(() => {
    const unsubs = pdis.map((pdi) => {
      const metasQ = query(
        collection(firebaseDb, "pdis", pdi.id, "metas"),
        orderBy("createdAt", "asc"),
      );
      return onSnapshot(metasQ, (snap) => {
        const list: Meta[] = snap.docs.map((d) => {
          const data = d.data();
          const status: MetaStatus =
            data.status === "em_andamento" || data.status === "concluido"
              ? data.status
              : "nao_iniciado";
          return {
            id: d.id,
            titulo: typeof data.titulo === "string" ? data.titulo : "",
            descricao: typeof data.descricao === "string" ? data.descricao : "",
            status,
            anotacoesAcompanhamento:
              typeof data.anotacoesAcompanhamento === "string" ? data.anotacoesAcompanhamento : "",
            linkEvidencia: typeof data.linkEvidencia === "string" ? data.linkEvidencia : "",
            prazo: typeof data.prazo === "string" ? data.prazo : null,
          };
        });
        setMetasByPdi((prev) => ({ ...prev, [pdi.id]: list }));
      });
    });
    return () => unsubs.forEach((u) => u());
  }, [pdis]);

  async function createPdi() {
    if (!user || !userId || !canManageFull) return;
    const titulo = newPdiTitulo.trim();
    if (!titulo) {
      toast({ title: "Informe o título do PDI", variant: "destructive" });
      return;
    }
    if (!newPdiCicloInicio) {
      toast({ title: "Informe a data de início do ciclo", variant: "destructive" });
      return;
    }
    if (newPdiCicloFim && newPdiCicloFim < newPdiCicloInicio) {
      toast({ title: "A data final deve ser posterior à inicial", variant: "destructive" });
      return;
    }
    setSavingPdi(true);
    try {
      await addDoc(collection(firebaseDb, "pdis"), {
        userId,
        titulo,
        descricao: newPdiDescricao.trim(),
        comentariosColaborador: "",
        cicloInicio: newPdiCicloInicio,
        cicloFim: newPdiCicloFim || null,
        createdBy: user.uid,
        createdByName: profile?.name ?? null,
        createdAt: serverTimestamp(),
      });
      toast({ title: "PDI criado" });
      setNewPdiOpen(false);
      setNewPdiTitulo("");
      setNewPdiDescricao("");
      setNewPdiCicloInicio("");
      setNewPdiCicloFim("");
    } catch (err) {
      console.error("[pdi] create", err);

      toast({
        title: "Erro ao criar PDI",
        description: err instanceof Error ? err.message : "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setSavingPdi(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!userId) return <Navigate to="/hub" replace />;
  if (!hasAccess) return <Navigate to="/hub" replace />;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-4xl space-y-6 py-8">
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild size="sm" variant="outline">
            <Link to={canManageFull && !isSelf ? "/pdis" : "/hub"}>
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            {colaborador?.avatarUrl ? (
              <img src={colaborador.avatarUrl} alt={colaborador.name} className="h-12 w-12 rounded-full object-cover" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 font-display text-primary">
                {(colaborador?.name ?? colaborador?.email ?? "?")[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl text-foreground">
                {isSelf ? "Meu PDI" : `PDI de ${colaborador?.name ?? "Colaborador"}`}
              </h1>
              <p className="text-sm text-muted-foreground">{colaborador?.email}</p>
            </div>
          </div>
          <div className="ml-auto">
            {canManageFull && (
              <Dialog open={newPdiOpen} onOpenChange={setNewPdiOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4" />
                    Novo PDI
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Novo PDI</DialogTitle>
                    <DialogDescription>
                      Crie um plano de desenvolvimento para o colaborador.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div>
                      <label className="boarding-label">Título</label>
                      <Input
                        value={newPdiTitulo}
                        onChange={(e) => setNewPdiTitulo(e.target.value)}
                        placeholder="Ex.: PDI 2026 - Liderança"
                        maxLength={120}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="boarding-label">Início do ciclo</label>
                        <Input
                          type="date"
                          value={newPdiCicloInicio}
                          onChange={(e) => setNewPdiCicloInicio(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="boarding-label">Fim do ciclo (opcional)</label>
                        <Input
                          type="date"
                          value={newPdiCicloFim}
                          onChange={(e) => setNewPdiCicloFim(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="boarding-label">Descrição (opcional)</label>
                      <Textarea
                        value={newPdiDescricao}
                        onChange={(e) => setNewPdiDescricao(e.target.value)}
                        rows={4}
                        maxLength={2000}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setNewPdiOpen(false)} disabled={savingPdi}>
                      Cancelar
                    </Button>
                    <Button onClick={() => void createPdi()} disabled={savingPdi}>
                      {savingPdi ? "Salvando…" : "Criar PDI"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {fetching ? (
          <p className="text-muted-foreground">Carregando PDIs…</p>
        ) : pdis.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-display text-lg text-foreground">Nenhum PDI cadastrado</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {canManageFull
                ? "Crie o primeiro PDI deste colaborador."
                : "Seu gestor ainda não criou um PDI para você."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pdis.map((pdi) => (
              <PdiCard
                key={pdi.id}
                pdi={pdi}
                metas={metasByPdi[pdi.id] ?? []}
                canManageFull={canManageFull}
                isSelf={isSelf}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function PdiCard({
  pdi,
  metas,
  canManageFull,
  isSelf,
}: {
  pdi: Pdi;
  metas: Meta[];
  canManageFull: boolean;
  isSelf: boolean;
}) {
  const [comentarios, setComentarios] = useState(pdi.comentariosColaborador);
  const [savingComentarios, setSavingComentarios] = useState(false);

  useEffect(() => setComentarios(pdi.comentariosColaborador), [pdi.comentariosColaborador]);

  // criar meta
  const [newMetaOpen, setNewMetaOpen] = useState(false);
  const [metaTitulo, setMetaTitulo] = useState("");
  const [metaDescricao, setMetaDescricao] = useState("");
  const [metaPrazo, setMetaPrazo] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  const concluidas = useMemo(() => metas.filter((m) => m.status === "concluido").length, [metas]);

  async function saveComentarios() {
    setSavingComentarios(true);
    try {
      await updateDoc(doc(firebaseDb, "pdis", pdi.id), {
        comentariosColaborador: comentarios.trim().slice(0, 2000),
      });
      toast({ title: "Comentários salvos" });
    } catch (err) {
      console.error("[pdi] save coment", err);
      toast({
        title: "Erro ao salvar",
        description: err instanceof Error ? err.message : "",
        variant: "destructive",
      });
    } finally {
      setSavingComentarios(false);
    }
  }

  async function deletePdi() {
    try {
      await deleteDoc(doc(firebaseDb, "pdis", pdi.id));
      toast({ title: "PDI excluído" });
    } catch (err) {
      console.error("[pdi] delete", err);
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  }

  async function createMeta() {
    const titulo = metaTitulo.trim();
    if (!titulo) {
      toast({ title: "Informe o título da meta", variant: "destructive" });
      return;
    }
    setSavingMeta(true);
    try {
      await addDoc(collection(firebaseDb, "pdis", pdi.id, "metas"), {
        titulo,
        descricao: metaDescricao.trim(),
        prazo: metaPrazo.trim() || null,
        status: "nao_iniciado" as MetaStatus,
        anotacoesAcompanhamento: "",
        linkEvidencia: "",
        createdAt: serverTimestamp(),
      });
      toast({ title: "Meta adicionada" });
      setNewMetaOpen(false);
      setMetaTitulo("");
      setMetaDescricao("");
      setMetaPrazo("");
    } catch (err) {
      console.error("[pdi] create meta", err);
      toast({
        title: "Erro ao criar meta",
        description: err instanceof Error ? err.message : "",
        variant: "destructive",
      });
    } finally {
      setSavingMeta(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-xl text-foreground">{pdi.titulo}</h2>
          {formatCycleRange(pdi.cicloInicio, pdi.cicloFim) && (
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-primary">
              Ciclo: {formatCycleRange(pdi.cicloInicio, pdi.cicloFim)}
            </p>
          )}
          {pdi.descricao && (
            <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">{pdi.descricao}</p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Criado por {pdi.createdByName ?? "—"} · {metas.length} meta(s) · {concluidas} concluída(s)
          </p>

        </div>
        {canManageFull && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir PDI?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação não pode ser desfeita. As metas vinculadas também serão removidas da listagem.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => void deletePdi()}>Excluir</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm uppercase tracking-wider text-muted-foreground">Metas</h3>
          {canManageFull && (
            <Dialog open={newMetaOpen} onOpenChange={setNewMetaOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="h-4 w-4" />
                  Nova meta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nova meta</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <label className="boarding-label">Título</label>
                    <Input value={metaTitulo} onChange={(e) => setMetaTitulo(e.target.value)} maxLength={160} />
                  </div>
                  <div>
                    <label className="boarding-label">Descrição</label>
                    <Textarea value={metaDescricao} onChange={(e) => setMetaDescricao(e.target.value)} rows={3} maxLength={2000} />
                  </div>
                  <div>
                    <label className="boarding-label">Prazo (opcional)</label>
                    <Input value={metaPrazo} onChange={(e) => setMetaPrazo(e.target.value)} placeholder="Ex.: Dez/2026" />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setNewMetaOpen(false)} disabled={savingMeta}>
                    Cancelar
                  </Button>
                  <Button onClick={() => void createMeta()} disabled={savingMeta}>
                    {savingMeta ? "Salvando…" : "Adicionar"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {metas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma meta cadastrada ainda.</p>
        ) : (
          <Accordion type="multiple" className="space-y-2">
            {metas.map((meta) => (
              <MetaItem
                key={meta.id}
                pdiId={pdi.id}
                meta={meta}
                canManageFull={canManageFull}
                isSelf={isSelf}
              />
            ))}
          </Accordion>
        )}
      </div>

      {/* Comentários do colaborador */}
      <div className="mt-5 rounded-lg border border-border bg-background/50 p-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <h3 className="font-display text-sm uppercase tracking-wider text-muted-foreground">
            Comentários do colaborador
          </h3>
        </div>
        {isSelf ? (
          <>
            <Textarea
              className="mt-2"
              value={comentarios}
              onChange={(e) => setComentarios(e.target.value)}
              placeholder="Compartilhe sua perspectiva, dificuldades ou avanços neste PDI…"
              rows={3}
              maxLength={2000}
            />
            <div className="mt-2 flex justify-end">
              <Button size="sm" onClick={() => void saveComentarios()} disabled={savingComentarios}>
                <Save className="h-4 w-4" />
                {savingComentarios ? "Salvando…" : "Salvar comentários"}
              </Button>
            </div>
          </>
        ) : (
          <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">
            {pdi.comentariosColaborador || (
              <span className="text-muted-foreground italic">
                O colaborador ainda não registrou comentários.
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

function MetaItem({
  pdiId,
  meta,
  canManageFull,
  isSelf,
}: {
  pdiId: string;
  meta: Meta;
  canManageFull: boolean;
  isSelf: boolean;
}) {
  const [anotacoes, setAnotacoes] = useState(meta.anotacoesAcompanhamento);
  const [evidencia, setEvidencia] = useState(meta.linkEvidencia);
  const [saving, setSaving] = useState<"status" | "anotacoes" | "evidencia" | null>(null);

  useEffect(() => setAnotacoes(meta.anotacoesAcompanhamento), [meta.anotacoesAcompanhamento]);
  useEffect(() => setEvidencia(meta.linkEvidencia), [meta.linkEvidencia]);

  const canEditStatus = canManageFull || isSelf;
  const canEditAnotacoes = canManageFull;
  const canEditEvidencia = canManageFull || isSelf;

  async function updateField(patch: Record<string, unknown>, key: "status" | "anotacoes" | "evidencia") {
    setSaving(key);
    try {
      await updateDoc(doc(firebaseDb, "pdis", pdiId, "metas", meta.id), patch);
      toast({ title: "Meta atualizada" });
    } catch (err) {
      console.error("[meta] update", err);
      toast({
        title: "Erro ao atualizar",
        description: err instanceof Error ? err.message : "",
        variant: "destructive",
      });
    } finally {
      setSaving(null);
    }
  }

  async function deleteMeta() {
    try {
      await deleteDoc(doc(firebaseDb, "pdis", pdiId, "metas", meta.id));
      toast({ title: "Meta excluída" });
    } catch (err) {
      console.error("[meta] delete", err);
      toast({ title: "Erro ao excluir meta", variant: "destructive" });
    }
  }

  return (
    <AccordionItem value={meta.id} className="rounded-lg border border-border bg-background/40 px-3">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex flex-1 items-center gap-3 pr-3 text-left">
          <Badge className={META_STATUS_BADGE[meta.status]} variant="secondary">
            {META_STATUS_LABEL[meta.status]}
          </Badge>
          <span className="flex-1 truncate font-medium text-foreground">{meta.titulo}</span>
          {meta.prazo && <span className="text-xs text-muted-foreground">{meta.prazo}</span>}
        </div>
      </AccordionTrigger>
      <AccordionContent className="space-y-4 pb-4">
        {meta.descricao && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{meta.descricao}</p>
        )}

        <div>
          <label className="boarding-label">Status</label>
          <Select
            value={meta.status}
            onValueChange={(v) => void updateField({ status: v }, "status")}
            disabled={!canEditStatus || saving === "status"}
          >
            <SelectTrigger className="h-9 w-full sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="nao_iniciado">Não iniciado</SelectItem>
              <SelectItem value="em_andamento">Em andamento</SelectItem>
              <SelectItem value="concluido">Concluído</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="boarding-label flex items-center gap-2">
            <MessageSquare className="h-3.5 w-3.5" />
            Anotações do acompanhamento (gestor)
          </label>
          <Textarea
            value={anotacoes}
            onChange={(e) => setAnotacoes(e.target.value)}
            rows={3}
            disabled={!canEditAnotacoes}
            placeholder={
              canEditAnotacoes
                ? "Registre aqui as reuniões mensais, feedbacks e próximos passos…"
                : "Apenas o gestor pode editar."
            }
            maxLength={4000}
          />
          {canEditAnotacoes && (
            <div className="mt-2 flex justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void updateField({ anotacoesAcompanhamento: anotacoes.slice(0, 4000) }, "anotacoes")
                }
                disabled={saving === "anotacoes"}
              >
                <Save className="h-4 w-4" />
                {saving === "anotacoes" ? "Salvando…" : "Salvar anotações"}
              </Button>
            </div>
          )}
        </div>

        <div>
          <label className="boarding-label flex items-center gap-2">
            <LinkIcon className="h-3.5 w-3.5" />
            Link de evidência
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              value={evidencia}
              onChange={(e) => setEvidencia(e.target.value)}
              placeholder="https://… (certificado, documento, etc.)"
              disabled={!canEditEvidencia}
            />
            {evidencia && (
              <Button asChild size="sm" variant="outline">
                <a href={evidencia} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Abrir
                </a>
              </Button>
            )}
          </div>
          {canEditEvidencia && (
            <div className="mt-2 flex justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!isValidUrl(evidencia)) {
                    toast({ title: "URL inválida", description: "Use uma URL http(s) válida.", variant: "destructive" });
                    return;
                  }
                  void updateField({ linkEvidencia: evidencia.trim() }, "evidencia");
                }}
                disabled={saving === "evidencia"}
              >
                <Save className="h-4 w-4" />
                {saving === "evidencia" ? "Salvando…" : "Salvar link"}
              </Button>
            </div>
          )}
        </div>

        {canManageFull && (
          <div className="flex justify-end border-t border-border pt-3">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Trash2 className="h-4 w-4" />
                  Excluir meta
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir esta meta?</AlertDialogTitle>
                  <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void deleteMeta()}>Excluir</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}
