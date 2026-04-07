import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { Link } from "react-router-dom";
import { DEPARTMENTS } from "@/lib/profile";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  photoURL: string;
  nickname: string;
  department: string;
};

export default function Team() {
  const { user } = useAuth();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDocs(collection(firebaseDb, "users"));
        const list: TeamMember[] = [];
        snap.forEach((d) => {
          const data = d.data();
          list.push({
            id: d.id,
            name: data.name || data.email || "Sem nome",
            email: data.email || "",
            photoURL: data.profile?.photoURL || data.photoURL || data.avatarUrl || "",
            nickname: data.profile?.nickname || "",
            department: data.profile?.department || "",
          });
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setMembers(list);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const filtered = filter ? members.filter((m) => m.department === filter) : members;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-3xl py-8 pb-20">
        <h1 className="mb-2 font-display text-2xl text-foreground">Tripulação</h1>
        <p className="mb-6 text-sm text-muted-foreground">Conheça quem faz parte desta jornada</p>

        {/* Filter */}
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => setFilter("")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              !filter ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            Todos
          </button>
          {DEPARTMENTS.map((d) => (
            <button
              key={d}
              onClick={() => setFilter(d)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === d ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Nenhum tripulante encontrado.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((m) => (
              <Link
                key={m.id}
                to={`/perfil/${m.id}`}
                className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
              >
                {m.photoURL ? (
                  <img src={m.photoURL} alt={m.name} className="h-12 w-12 rounded-full border border-border object-cover" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-primary/10 font-display text-sm text-primary">
                    {m.name[0]?.toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{m.name}</p>
                  {m.nickname && <p className="truncate text-xs text-muted-foreground">"{m.nickname}"</p>}
                  {m.department && (
                    <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                      {m.department}
                    </span>
                  )}
                </div>
                {m.id === user?.uid && (
                  <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-medium text-accent-foreground">Você</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
