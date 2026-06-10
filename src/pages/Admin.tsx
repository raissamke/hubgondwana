import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { ArrowLeft, ShieldCheck, Users, UsersRound } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { TrailEditor } from "@/components/admin/TrailEditor";
import { useContentModules } from "@/hooks/useContentModules";
import { isAdminEmail } from "@/lib/admins";
import { toast } from "@/hooks/use-toast";

type UserRole = "admin" | "gestor" | "user";

type UserRecord = {
  id: string;
  name?: string;
  email?: string;
  completedLessons: string[];
  role: UserRole;
  subordinateIds: string[];
};

const roleLabel: Record<UserRole, string> = {
  admin: "Admin",
  gestor: "Gestor",
  user: "Usuário",
};

export default function Admin() {
  const { user, isAdmin, isLoading } = useAuth();
  const { totalLessons } = useContentModules();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [teamDialogUser, setTeamDialogUser] = useState<UserRecord | null>(null);
  const [teamDraft, setTeamDraft] = useState<string[]>([]);
  const [teamSearch, setTeamSearch] = useState("");
  const [savingTeam, setSavingTeam] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;

    const fetchUsers = async () => {
      try {
        const snapshot = await getDocs(collection(firebaseDb, "users"));
        const records: UserRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          const completed = Array.isArray(data.completedLessons)
            ? data.completedLessons.filter((v: unknown): v is string => typeof v === "string")
            : [];
          let role: UserRole = "user";
          if (data.role === "admin" || isAdminEmail(data.email)) role = "admin";
          else if (data.role === "gestor") role = "gestor";
          const subordinateIds = Array.isArray(data.subordinateIds)
            ? data.subordinateIds.filter((v: unknown): v is string => typeof v === "string")
            : [];
          return {
            id: d.id,
            name: typeof data.name === "string" ? data.name : undefined,
            email: typeof data.email === "string" ? data.email : undefined,
            completedLessons: completed,
            role,
            subordinateIds,
          };
        });
        setUsers(records);
      } catch (err) {
        console.error("[admin] fetch users", err);
      } finally {
        setIsFetching(false);
      }
    };

    void fetchUsers();
  }, [isAdmin]);

  async function changeRole(record: UserRecord, newRole: UserRole) {
    setUpdatingId(record.id);
    try {
      await updateDoc(doc(firebaseDb, "users", record.id), { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === record.id ? { ...u, role: newRole } : u)));
      toast({
        title: `Permissão alterada para ${roleLabel[newRole]}`,
        description: record.name ?? record.email ?? record.id,
      });
    } catch (err) {
      console.error("[admin] update role", err);
      toast({
        title: "Erro ao atualizar permissão",
        description: err instanceof Error ? err.message : "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  function openTeamDialog(record: UserRecord) {
    setTeamDialogUser(record);
    setTeamDraft(record.subordinateIds);
    setTeamSearch("");
  }

  async function saveTeam() {
    if (!teamDialogUser) return;
    setSavingTeam(true);
    try {
      await updateDoc(doc(firebaseDb, "users", teamDialogUser.id), {
        subordinateIds: teamDraft,
      });
      setUsers((prev) =>
        prev.map((u) => (u.id === teamDialogUser.id ? { ...u, subordinateIds: teamDraft } : u)),
      );
      toast({ title: "Equipe atualizada", description: `${teamDraft.length} colaborador(es)` });
      setTeamDialogUser(null);
    } catch (err) {
      console.error("[admin] save team", err);
      toast({
        title: "Erro ao salvar equipe",
        description: err instanceof Error ? err.message : "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setSavingTeam(false);
    }
  }

  const teamCandidates = useMemo(() => {
    if (!teamDialogUser) return [];
    const q = teamSearch.trim().toLowerCase();
    return users
      .filter((u) => u.id !== teamDialogUser.id)
      .filter((u) =>
        !q ||
        (u.name ?? "").toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q),
      );
  }, [users, teamDialogUser, teamSearch]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/hub" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-6xl space-y-6 py-8">
        <div className="flex items-center gap-4">
          <Button asChild size="sm" variant="outline">
            <Link to="/hub">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          <div>
            <h1 className="font-display text-3xl text-foreground">Painel Admin</h1>
            <p className="text-sm text-muted-foreground">
              Gestão de progresso, permissões e conteúdo institucional
            </p>
          </div>
        </div>

        <Tabs defaultValue="usuarios" className="space-y-4">
          <TabsList>
            <TabsTrigger value="usuarios">Usuários</TabsTrigger>
            <TabsTrigger value="trilha">Trilha de Conhecimento</TabsTrigger>
          </TabsList>

          <TabsContent value="usuarios" className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </span>
                <div>
                  <p className="boarding-label">Total de Usuários</p>
                  <p className="font-display text-2xl text-foreground">{users.length}</p>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-card">
              {isFetching ? (
                <div className="p-8 text-center text-muted-foreground">Carregando usuários…</div>
              ) : users.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">Nenhum usuário encontrado.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="px-4 py-3 text-left font-semibold text-foreground">Nome</th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground">Email</th>
                        <th className="px-4 py-3 text-center font-semibold text-foreground">Permissão</th>
                        <th className="px-4 py-3 text-center font-semibold text-foreground">Aulas</th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground min-w-[160px]">Progresso</th>
                        <th className="px-4 py-3 text-right font-semibold text-foreground">Equipe</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const pct = totalLessons > 0
                          ? Math.round((u.completedLessons.length / totalLessons) * 100)
                          : 0;
                        const isSelf = u.id === user.uid;
                        const isImmutableAdmin = isAdminEmail(u.email);
                        const canManageTeam = u.role === "gestor" || u.role === "admin";
                        return (
                          <tr key={u.id} className="border-b border-border/40 last:border-0">
                            <td className="px-4 py-3 font-medium text-foreground">{u.name ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.email ?? u.id}</td>
                            <td className="px-4 py-3 text-center">
                              <Select
                                value={u.role}
                                onValueChange={(v) => changeRole(u, v as UserRole)}
                                disabled={isSelf || isImmutableAdmin || updatingId === u.id}
                              >
                                <SelectTrigger className="h-8 w-[120px] mx-auto">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="user">Usuário</SelectItem>
                                  <SelectItem value="gestor">Gestor</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="px-4 py-3 text-center text-foreground">
                              {u.completedLessons.length}/{totalLessons}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <Progress value={pct} className="h-2 flex-1" />
                                <span className="w-10 text-right text-xs text-muted-foreground">{pct}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {canManageTeam ? (
                                <Button size="sm" variant="outline" onClick={() => openTeamDialog(u)}>
                                  <UsersRound className="h-4 w-4" />
                                  {u.subordinateIds.length > 0 ? `${u.subordinateIds.length} pessoa(s)` : "Definir equipe"}
                                </Button>
                              ) : (
                                <Badge variant="secondary" className="opacity-60">
                                  <ShieldCheck className="h-3 w-3 mr-1" />
                                  —
                                </Badge>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="trilha">
            <TrailEditor />
          </TabsContent>
        </Tabs>

        <Dialog open={!!teamDialogUser} onOpenChange={(open) => !open && setTeamDialogUser(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Equipe de {teamDialogUser?.name ?? teamDialogUser?.email}</DialogTitle>
              <DialogDescription>
                Selecione os colaboradores que reportam a este gestor. Apenas a equipe selecionada aparecerá em "PDIs da Equipe".
              </DialogDescription>
            </DialogHeader>
            <Input
              placeholder="Buscar por nome ou email…"
              value={teamSearch}
              onChange={(e) => setTeamSearch(e.target.value)}
            />
            <ScrollArea className="h-72 rounded-md border border-border">
              <div className="divide-y divide-border">
                {teamCandidates.map((c) => {
                  const checked = teamDraft.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted/40"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => {
                          setTeamDraft((prev) =>
                            v ? [...prev, c.id] : prev.filter((id) => id !== c.id),
                          );
                        }}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">{c.name ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{c.email}</p>
                      </div>
                    </label>
                  );
                })}
                {teamCandidates.length === 0 && (
                  <p className="p-4 text-center text-sm text-muted-foreground">Nenhum usuário encontrado.</p>
                )}
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setTeamDialogUser(null)} disabled={savingTeam}>
                Cancelar
              </Button>
              <Button onClick={() => void saveTeam()} disabled={savingTeam}>
                {savingTeam ? "Salvando…" : "Salvar equipe"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
