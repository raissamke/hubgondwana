import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { getQuickAccessIcon } from "@/lib/quickAccessIcons";
import { IconPicker } from "@/components/hub/IconPicker";
import {
  createQuickAccessCard,
  deleteQuickAccessCard,
  generateQuickAccessId,
  saveQuickAccessHidden,
  saveQuickAccessOrder,
  saveQuickAccessPersonalCards,
  seedLegacyQuickAccessCards,
  subscribeToQuickAccessCards,
  subscribeToQuickAccessPrefs,
  updateQuickAccessCard,
  type PersonalQuickAccessCard,
  type QuickAccessCard,
  type QuickAccessCategory,
  type QuickAccessPrefs,
} from "@/lib/quickAccess";

type CategoryFilter = "todos" | QuickAccessCategory;

type MergedCard = QuickAccessCard & { source: "global" | "personal" };

const EMPTY_PREFS: QuickAccessPrefs = { order: [], hidden: [], personalCards: [] };

const CATEGORY_LABEL: Record<string, string> = {
  produtos: "Produtos",
  vendas: "Vendas",
  todos: "Todos (aparece nas duas)",
};

type CardDraft = {
  label: string;
  description: string;
  href: string;
  icon: string;
  external: boolean;
  category: QuickAccessCategory;
  visibleToAll: boolean;
};

const EMPTY_DRAFT: CardDraft = {
  label: "",
  description: "",
  href: "",
  icon: "link-2",
  external: true,
  category: "produtos",
  visibleToAll: true,
};

export function DepartureBoard() {
  const { user, isAdmin } = useAuth();

  const [globalCards, setGlobalCards] = useState<QuickAccessCard[]>([]);
  const [isLoadingGlobal, setIsLoadingGlobal] = useState(true);
  const [prefs, setPrefs] = useState<QuickAccessPrefs>(EMPTY_PREFS);
  const [category, setCategory] = useState<CategoryFilter>("todos");
  const [editMode, setEditMode] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<MergedCard | null>(null);
  const [draft, setDraft] = useState<CardDraft>(EMPTY_DRAFT);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToQuickAccessCards((cards) => {
      setGlobalCards(cards);
      setIsLoadingGlobal(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setPrefs(EMPTY_PREFS);
      return;
    }
    const unsubscribe = subscribeToQuickAccessPrefs(user.uid, setPrefs);
    return unsubscribe;
  }, [user]);

  // Ordem completa (todas as categorias) — usada como base pra calcular a
  // posição de cada card ao reordenar, mesmo com um filtro de categoria ativo.
  const fullOrderedCards = useMemo(() => {
    const globalVisible = globalCards
      .filter((c) => !prefs.hidden.includes(c.id))
      .map((c) => ({ ...c, source: "global" as const }));
    const personal = prefs.personalCards.map((c) => ({ ...c, source: "personal" as const }));
    const all = [...globalVisible, ...personal];

    const orderIndex = new Map(prefs.order.map((id, idx) => [id, idx]));
    return [...all].sort((a, b) => {
      const ai = orderIndex.has(a.id) ? orderIndex.get(a.id)! : Number.MAX_SAFE_INTEGER + a.order;
      const bi = orderIndex.has(b.id) ? orderIndex.get(b.id)! : Number.MAX_SAFE_INTEGER + b.order;
      return ai - bi;
    });
  }, [globalCards, prefs]);

  const visibleCards = useMemo(
    () =>
      category === "todos"
        ? fullOrderedCards
        : fullOrderedCards.filter((c) => c.category === category || c.category === "todos"),
    [fullOrderedCards, category],
  );

  const hiddenGlobalCards = useMemo(
    () => globalCards.filter((c) => prefs.hidden.includes(c.id)),
    [globalCards, prefs.hidden],
  );

  async function moveCard(id: string, direction: -1 | 1) {
    if (!user) return;
    const idsInView = visibleCards.map((c) => c.id);
    const idx = idsInView.indexOf(id);
    const swapWithId = idsInView[idx + direction];
    if (!swapWithId) return;

    const fullIds = fullOrderedCards.map((c) => c.id);
    const ai = fullIds.indexOf(id);
    const bi = fullIds.indexOf(swapWithId);
    const newFullIds = [...fullIds];
    [newFullIds[ai], newFullIds[bi]] = [newFullIds[bi], newFullIds[ai]];

    try {
      await saveQuickAccessOrder(user.uid, newFullIds);
    } catch (err) {
      console.error("[DepartureBoard] moveCard", err);
      toast({ title: "Erro ao reordenar", variant: "destructive" });
    }
  }

  async function hideCard(id: string) {
    if (!user) return;
    try {
      await saveQuickAccessHidden(user.uid, [...prefs.hidden, id]);
    } catch (err) {
      console.error("[DepartureBoard] hideCard", err);
      toast({ title: "Erro ao ocultar", variant: "destructive" });
    }
  }

  async function restoreHidden() {
    if (!user) return;
    try {
      await saveQuickAccessHidden(user.uid, []);
    } catch (err) {
      console.error("[DepartureBoard] restoreHidden", err);
      toast({ title: "Erro ao restaurar", variant: "destructive" });
    }
  }

  async function removePersonalCard(id: string) {
    if (!user) return;
    try {
      await saveQuickAccessPersonalCards(
        user.uid,
        prefs.personalCards.filter((c) => c.id !== id),
      );
      await saveQuickAccessOrder(user.uid, prefs.order.filter((cardId) => cardId !== id));
    } catch (err) {
      console.error("[DepartureBoard] removePersonalCard", err);
      toast({ title: "Erro ao remover", variant: "destructive" });
    }
  }

  async function deleteGlobalCard(id: string) {
    try {
      await deleteQuickAccessCard(id);
      toast({ title: "Acesso removido" });
    } catch (err) {
      console.error("[DepartureBoard] deleteGlobalCard", err);
      toast({ title: "Erro ao excluir", variant: "destructive" });
    }
  }

  function openCreateDialog() {
    setEditingCard(null);
    setDraft({ ...EMPTY_DRAFT, visibleToAll: isAdmin });
    setDialogOpen(true);
  }

  function openEditDialog(card: MergedCard) {
    setEditingCard(card);
    setDraft({
      label: card.label,
      description: card.description,
      href: card.href,
      icon: card.icon,
      external: card.external,
      category: card.category,
      visibleToAll: card.source === "global",
    });
    setDialogOpen(true);
  }

  async function handleSubmit() {
    if (!user) return;
    const label = draft.label.trim();
    const href = draft.href.trim();
    if (!label || !href) {
      toast({ title: "Preencha nome e link", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      if (editingCard) {
        if (editingCard.source === "global") {
          await updateQuickAccessCard(editingCard.id, {
            label,
            description: draft.description.trim(),
            href,
            icon: draft.icon,
            external: draft.external,
            category: draft.category,
          });
        } else {
          await saveQuickAccessPersonalCards(
            user.uid,
            prefs.personalCards.map((c) =>
              c.id === editingCard.id
                ? { ...c, label, description: draft.description.trim(), href, icon: draft.icon, external: draft.external, category: draft.category }
                : c,
            ),
          );
        }
        toast({ title: "Acesso atualizado" });
      } else if (isAdmin && draft.visibleToAll) {
        await createQuickAccessCard({
          label,
          description: draft.description.trim(),
          href,
          icon: draft.icon,
          external: draft.external,
          category: draft.category,
          order: globalCards.length,
        });
        toast({ title: "Acesso criado para todo mundo" });
      } else {
        const newCard: PersonalQuickAccessCard = {
          id: generateQuickAccessId("personal"),
          label,
          description: draft.description.trim(),
          href,
          icon: draft.icon,
          external: draft.external,
          category: draft.category,
          order: prefs.personalCards.length,
        };
        await saveQuickAccessPersonalCards(user.uid, [...prefs.personalCards, newCard]);
        await saveQuickAccessOrder(user.uid, [...prefs.order, newCard.id]);
        toast({ title: "Acesso adicionado ao seu perfil" });
      }
      setDialogOpen(false);
    } catch (err) {
      console.error("[DepartureBoard] handleSubmit", err);
      toast({ title: "Erro ao salvar", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSeedLegacy() {
    setIsSeeding(true);
    try {
      await seedLegacyQuickAccessCards();
      toast({ title: "Acessos importados" });
    } catch (err) {
      console.error("[DepartureBoard] handleSeedLegacy", err);
      toast({ title: "Erro ao importar", variant: "destructive" });
    } finally {
      setIsSeeding(false);
    }
  }

  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
      <div className="mb-1 flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-foreground">
            🎫 Acessos do Terminal
          </h2>
          <p className="text-sm text-muted-foreground">
            Tudo que você precisa para operar o dia.
          </p>
        </div>
        <Button
          size="sm"
          variant={editMode ? "default" : "outline"}
          onClick={() => setEditMode((v) => !v)}
        >
          <Settings className="h-4 w-4" />
          {editMode ? "Concluir" : "Configurar"}
        </Button>
      </div>

      <Tabs value={category} onValueChange={(v) => setCategory(v as CategoryFilter)} className="mt-3">
        <TabsList>
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="vendas">Vendas</TabsTrigger>
        </TabsList>
      </Tabs>

      {editMode && hiddenGlobalCards.length > 0 && (
        <button
          onClick={() => void restoreHidden()}
          className="mt-3 text-xs text-muted-foreground underline decoration-dotted underline-offset-2 hover:text-foreground"
        >
          {hiddenGlobalCards.length} acesso(s) oculto(s) na sua visão — restaurar todos
        </button>
      )}

      {isLoadingGlobal ? (
        <div className="mt-6 flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : visibleCards.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          {globalCards.length === 0 && isAdmin ? (
            <>
              <Sparkles className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 font-display text-lg text-foreground">
                Nenhum acesso cadastrado ainda. Importar os 12 acessos que já existiam?
              </p>
              <Button
                onClick={() => void handleSeedLegacy()}
                disabled={isSeeding}
                className="mt-4"
              >
                {isSeeding ? "Importando…" : "Importar acessos atuais"}
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum acesso nessa categoria ainda.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
          {visibleCards.map((card, idx) => {
            const Icon = getQuickAccessIcon(card.icon);
            const canManage = card.source === "personal" || isAdmin;
            const cardBody = (
              <>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-primary/5 text-primary transition-all duration-200 group-hover:bg-primary/10 group-hover:shadow-[0_0_12px_-3px_hsl(var(--primary)/0.3)]">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="w-full">
                  <p className="text-sm font-semibold leading-tight text-foreground line-clamp-2">
                    {card.label}
                  </p>
                  {card.description && (
                    <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground line-clamp-2">
                      {card.description}
                    </p>
                  )}
                </div>
              </>
            );

            const baseClass =
              "group relative flex h-full min-h-[140px] flex-col items-start justify-start rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow";

            const wrapped = card.external ? (
              <a
                href={card.href}
                target="_blank"
                rel="noopener noreferrer"
                className={baseClass}
              >
                {cardBody}
              </a>
            ) : (
              <Link to={card.href} className={baseClass}>
                {cardBody}
              </Link>
            );

            if (!editMode) return <div key={card.id}>{wrapped}</div>;

            return (
              <div key={card.id} className={baseClass}>
                {wrapped}
                <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={() => void moveCard(card.id, -1)}
                    className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"
                    disabled={idx === 0}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => void moveCard(card.id, 1)}
                    className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"
                    disabled={idx === visibleCards.length - 1}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  {card.source === "global" && (
                    <button
                      onClick={() => void hideCard(card.id)}
                      className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted"
                    >
                      <EyeOff className="h-4 w-4" />
                    </button>
                  )}
                  {canManage && (
                    <button
                      onClick={() => openEditDialog(card)}
                      className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  {card.source === "personal" && (
                    <button
                      onClick={() => void removePersonalCard(card.id)}
                      className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  {card.source === "global" && isAdmin && (
                    <button
                      onClick={() => void deleteGlobalCard(card.id)}
                      className="flex h-6 w-6 items-center justify-center rounded text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {editMode && (
            <button
              onClick={openCreateDialog}
              className="flex h-full min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card p-4 text-muted-foreground transition-all hover:border-primary/50 hover:text-primary"
            >
              <Plus className="h-6 w-6" />
              <span className="text-xs font-medium">Adicionar acesso</span>
            </button>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCard ? "Editar acesso" : "Novo acesso"}</DialogTitle>
            <DialogDescription>
              {editingCard?.source === "global" || (!editingCard && isAdmin && draft.visibleToAll)
                ? "Visível para todo mundo no Hub."
                : "Visível só no seu perfil."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="card-label">Nome</Label>
              <Input
                id="card-label"
                value={draft.label}
                onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
                placeholder="Ex: Portal de Fornecedores"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="card-desc">Descrição (opcional)</Label>
              <Input
                id="card-desc"
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                placeholder="Ex: Cadastro e cotações"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="card-href">Link</Label>
              <Input
                id="card-href"
                value={draft.href}
                onChange={(e) =>
                  {
                    const value = e.target.value;
                    setDraft((d) => ({ ...d, href: value, external: value.startsWith("http") }));
                  }}
                placeholder="https://... ou /caminho-interno"
              />
            </div>

            <div className="flex items-center gap-3">
              <Switch
                id="card-external"
                checked={draft.external}
                onCheckedChange={(v) => setDraft((d) => ({ ...d, external: v }))}
              />
              <Label htmlFor="card-external" className="cursor-pointer">
                <span className="font-medium">Abrir em nova aba</span>{" "}
                <span className="text-xs text-muted-foreground">Ative para links externos</span>
              </Label>
            </div>

            <div className="grid gap-2">
              <Label>Categoria</Label>
              <Select
                value={draft.category}
                onValueChange={(v) => setDraft((d) => ({ ...d, category: v as QuickAccessCategory }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                                  <SelectContent>
                    <SelectItem value="produtos">{CATEGORY_LABEL.produtos}</SelectItem>
                    <SelectItem value="vendas">{CATEGORY_LABEL.vendas}</SelectItem>
                    <SelectItem value="todos">{CATEGORY_LABEL.todos}</SelectItem>
                  </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>Ícone</Label>
              <IconPicker
                value={draft.icon}
                onSelect={(icon) => setDraft((d) => ({ ...d, icon }))}
              />
            </div>
          </div>

          {isAdmin && !editingCard && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/50 p-3">
              <Switch
                id="card-visible-to-all"
                checked={draft.visibleToAll}
                onCheckedChange={(v) => setDraft((d) => ({ ...d, visibleToAll: v }))}
              />
              <Label htmlFor="card-visible-to-all" className="cursor-pointer">
                <span className="font-medium">Visível para todo mundo</span>{" "}
                <span className="text-xs text-muted-foreground">Desative para criar só no seu perfil</span>
              </Label>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSubmit()} disabled={isSaving}>
              {isSaving ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
