import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { useContentModules } from "@/hooks/useContentModules";
import { getCompletedTrailCount } from "@/components/gondwana/gondwana-progress";

type CrewMember = {
  id: string;
  name: string;
  coins: number;
};

function getStatus(coins: number): string {
  if (coins >= 100) return "Pousou no destino!";
  if (coins >= 81) return "Vôo";
  if (coins >= 40) return "Decolagem";
  if (coins >= 21) return "Embarcando";
  return "Última chamada";
}

export function CrewRanking() {
  const { user } = useAuth();
  const { flattenedLessons, totalLessons } = useContentModules();
  const [crew, setCrew] = useState<CrewMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(collection(firebaseDb, "users"));
        const members: CrewMember[] = [];

        snap.docs.forEach((doc) => {
          const data = doc.data();
          const completedLessons = Array.isArray(data.completedLessons) ? data.completedLessons : [];
          const trailCount = getCompletedTrailCount(completedLessons, flattenedLessons);
          const percent = totalLessons > 0 ? Math.round((trailCount / totalLessons) * 100) : 0;

          const fullName = data.name || data.email || "Tripulante";
          const firstName = fullName.split(" ")[0];

          members.push({
            id: doc.id,
            name: firstName,
            coins: percent,
          });
        });

        members.sort((a, b) => b.coins - a.coins);
        setCrew(members.slice(0, 10));
      } catch {
        setCrew([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [flattenedLessons, totalLessons]);

  if (loading) {
    return (
      <section className="animate-slide-up">
        <h2 className="mb-4 font-display text-2xl text-foreground">🛫 Ranking da Tripulação</h2>
        <div className="h-48 animate-pulse rounded-xl bg-muted/30" />
      </section>
    );
  }

  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.25s" }}>
      <h2 className="mb-4 font-display text-2xl text-foreground">🛫 Ranking da Tripulação</h2>

      <div className="overflow-hidden rounded-xl border border-border bg-[hsl(var(--foreground))] text-[hsl(var(--background))]">
        {/* Header */}
        <div className="grid grid-cols-[3rem_1fr_5rem_10rem] gap-2 border-b border-white/10 px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest text-green-400/70 sm:grid-cols-[3rem_1fr_5rem_12rem]">
          <span>#</span>
          <span>Nome</span>
          <span className="text-center">Moedas</span>
          <span className="text-right">Status</span>
        </div>

        {/* Rows */}
        {crew.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-green-400/50">
            Nenhum tripulante encontrado.
          </p>
        ) : (
          crew.map((member, i) => {
            const isMe = member.id === user?.uid;
            return (
              <div
                key={member.id}
                className={`grid grid-cols-[3rem_1fr_5rem_10rem] items-center gap-2 border-b border-white/5 px-4 py-2.5 font-mono text-sm transition-colors sm:grid-cols-[3rem_1fr_5rem_12rem] ${
                  isMe ? "bg-green-400/10 text-green-300" : "text-green-400/80"
                }`}
              >
                <span className="font-bold">{String(i + 1).padStart(2, "0")}</span>
                <span className="truncate">{member.name}{isMe ? " ✦" : ""}</span>
                <span className="text-center font-bold">{member.coins}</span>
                <span className="truncate text-right text-xs">{getStatus(member.coins)}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
