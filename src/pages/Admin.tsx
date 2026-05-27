import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { ArrowLeft, Users } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { TrailEditor } from "@/components/admin/TrailEditor";
import { useContentModules } from "@/hooks/useContentModules";
import { isAdminEmail } from "@/lib/admins";

type UserRecord = {
  id: string;
  name?: string;
  email?: string;
  completedLessons: string[];
};

export default function Admin() {
  const { user, isLoading } = useAuth();
  const { totalLessons } = useContentModules();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isFetching, setIsFetching] = useState(true);

  const isAdmin = isAdminEmail(user?.email);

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
          return {
            id: d.id,
            name: typeof data.name === "string" ? data.name : undefined,
            email: typeof data.email === "string" ? data.email : undefined,
            completedLessons: completed,
          };
        });
        setUsers(records);
      } catch {
        // silent
      } finally {
        setIsFetching(false);
      }
    };

    void fetchUsers();
  }, [isAdmin]);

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
              Gestão de progresso e conteúdo institucional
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
                        <th className="px-4 py-3 text-center font-semibold text-foreground">Aulas Concluídas</th>
                        <th className="px-4 py-3 text-left font-semibold text-foreground min-w-[180px]">Progresso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const pct = totalLessons > 0
                          ? Math.round((u.completedLessons.length / totalLessons) * 100)
                          : 0;
                        return (
                          <tr key={u.id} className="border-b border-border/40 last:border-0">
                            <td className="px-4 py-3 font-medium text-foreground">{u.name ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.email ?? u.id}</td>
                            <td className="px-4 py-3 text-center text-foreground">
                              {u.completedLessons.length}/{totalLessons}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <Progress value={pct} className="h-2 flex-1" />
                                <span className="w-10 text-right text-xs text-muted-foreground">{pct}%</span>
                              </div>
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
      </main>
    </div>
  );
}
