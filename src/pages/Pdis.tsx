import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { ArrowLeft, ClipboardList, Users } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";

type TeamMember = {
  id: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
  pdiCount: number;
};

export default function Pdis() {
  const { user, isAdmin, isGestor, subordinateIds, isLoading } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!user || !isGestor) return;

    const load = async () => {
      setFetching(true);
      try {
        const usersSnap = await getDocs(collection(firebaseDb, "users"));
        const allowedIds = isAdmin
          ? usersSnap.docs.map((d) => d.id).filter((id) => id !== user.uid)
          : subordinateIds;

        const list: TeamMember[] = [];
        for (const d of usersSnap.docs) {
          if (!allowedIds.includes(d.id)) continue;
          const data = d.data();
          const pdiSnap = await getDocs(
            query(collection(firebaseDb, "pdis"), where("userId", "==", d.id)),
          );
          list.push({
            id: d.id,
            name: typeof data.name === "string" ? data.name : undefined,
            email: typeof data.email === "string" ? data.email : undefined,
            avatarUrl: typeof data.avatarUrl === "string" ? data.avatarUrl : undefined,
            pdiCount: pdiSnap.size,
          });
        }
        list.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
        setMembers(list);
      } catch (err) {
        console.error("[pdis] load", err);
      } finally {
        setFetching(false);
      }
    };

    void load();
  }, [user, isAdmin, isGestor, subordinateIds]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isGestor) return <Navigate to="/hub" replace />;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-5xl space-y-6 py-8">
        <div className="flex items-center gap-4">
          <Button asChild size="sm" variant="outline">
            <Link to="/hub">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          <div>
            <h1 className="font-display text-3xl text-foreground">PDIs da Equipe</h1>
            <p className="text-sm text-muted-foreground">
              {isAdmin
                ? "Você é admin — visualizando todos os colaboradores."
                : "Acompanhe o desenvolvimento dos seus liderados diretos."}
            </p>
          </div>
        </div>

        {fetching ? (
          <p className="text-muted-foreground">Carregando equipe…</p>
        ) : members.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-display text-lg text-foreground">Nenhum colaborador vinculado</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isAdmin
                ? "Cadastre usuários para começar."
                : "Peça ao admin para vincular sua equipe no painel de gestão."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <Link
                key={m.id}
                to={`/pdis/${m.id}`}
                className="group rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-soft"
              >
                <div className="flex items-center gap-3">
                  {m.avatarUrl ? (
                    <img src={m.avatarUrl} alt={m.name} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-display text-sm text-primary">
                      {(m.name ?? m.email ?? "?")[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{m.name ?? "—"}</p>
                    <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    <ClipboardList className="h-4 w-4" />
                    {m.pdiCount} PDI(s)
                  </span>
                  <span className="text-xs text-primary group-hover:underline">Acompanhar →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
