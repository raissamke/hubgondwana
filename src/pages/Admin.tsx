import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { ArrowLeft, Users } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import { totalLessons } from "@/components/gondwana/gondwana-data";

const ADMIN_EMAIL = "marketing@gondwanabrasil.com.br";

type UserRecord = {
  id: string;
  name?: string;
  email?: string;
  completedLessons: string[];
};

export default function Admin() {
  const { user, isLoading } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isFetching, setIsFetching] = useState(true);

  const isAdmin = user?.email === ADMIN_EMAIL;

  useEffect(() => {
    if (!isAdmin) return;

    const fetchUsers = async () => {
      try {
        const snapshot = await getDocs(collection(firebaseDb, "users"));
        const records: UserRecord[] = snapshot.docs.map((doc) => {
          const data = doc.data();
          const completed = Array.isArray(data.completedLessons)
            ? data.completedLessons.filter((v: unknown): v is string => typeof v === "string")
            : [];
          return {
            id: doc.id,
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
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/platform" replace />;
  }

  return (
    <div className="gondwana-app min-h-screen py-6 sm:py-8">
      <main className="container max-w-5xl space-y-6">
        <div className="flex items-center gap-4">
          <Button asChild size="sm" variant="outline">
            <Link to="/platform">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          <div>
            <h1 className="font-display text-3xl">Painel Admin</h1>
            <p className="text-sm text-muted-foreground">Acompanhe o progresso da equipe em tempo real</p>
          </div>
        </div>

        <div className="gondwana-card p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border/70 bg-accent/60">
              <Users className="h-5 w-5 text-foreground" />
            </span>
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Total de Usuários</p>
              <p className="font-display text-2xl">{users.length}</p>
            </div>
          </div>
        </div>

        <div className="gondwana-card overflow-hidden">
          {isFetching ? (
            <div className="p-8 text-center text-muted-foreground">Carregando usuários…</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">Nenhum usuário encontrado.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-accent/40">
                     <th className="px-4 py-3 text-left font-semibold text-foreground">Nome</th>
                     <th className="px-4 py-3 text-left font-semibold text-foreground">Email</th>
                     <th className="px-4 py-3 text-center font-semibold text-foreground">Aulas Concluídas</th>
                     <th className="px-4 py-3 text-left font-semibold text-foreground min-w-[180px]">Progresso</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const pct = Math.round((u.completedLessons.length / totalLessons) * 100);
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
      </main>
    </div>
  );
}
