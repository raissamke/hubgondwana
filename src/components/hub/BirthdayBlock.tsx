import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { Cake } from "lucide-react";
import { Link } from "react-router-dom";

import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import {
  bucketBirthdays,
  formatBirthday,
  todayInSaoPaulo,
  type BirthdayPerson,
} from "@/lib/birthdays";
import { BirthdayCelebration } from "@/components/hub/BirthdayCelebration";

const celebrationKey = (uid: string) => {
  const { year, month, day } = todayInSaoPaulo();
  return `gondwana:birthday-celebration:${uid}:${year}-${month}-${day}`;
};

function Avatar({ person }: { person: BirthdayPerson }) {
  if (person.avatarUrl) {
    return (
      <img
        src={person.avatarUrl}
        alt={`Foto de ${person.name}`}
        loading="lazy"
        className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
      />
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-primary/10 font-display text-sm text-primary">
      {(person.name[0] || "?").toUpperCase()}
    </div>
  );
}

export function BirthdayBlock() {
  const { user, profile } = useAuth();
  const [people, setPeople] = useState<BirthdayPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(collection(firebaseDb, "users"));
        const list: BirthdayPerson[] = [];
        snap.docs.forEach((docSnap) => {
          const data = docSnap.data() as {
            name?: string;
            email?: string;
            photoURL?: string;
            avatarUrl?: string;
            profile?: {
              dia_aniversario?: unknown;
              mes_aniversario?: unknown;
              mostrar_aniversario?: unknown;
              photoURL?: string;
            };
          };
          const p = data.profile ?? {};
          if (p.mostrar_aniversario === false) return;
          const day = typeof p.dia_aniversario === "number" ? p.dia_aniversario : null;
          const month = typeof p.mes_aniversario === "number" ? p.mes_aniversario : null;
          if (!day || !month) return;

          list.push({
            id: docSnap.id,
            name: data.name || data.email || "Tripulante",
            avatarUrl: p.photoURL || data.photoURL || data.avatarUrl || "",
            day,
            month,
          });
        });
        setPeople(list);
      } catch {
        setPeople([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const { today, upcoming } = useMemo(() => bucketBirthdays(people), [people]);

  useEffect(() => {
    if (loading || today.length === 0 || !user) return;
    const key = celebrationKey(user.uid);
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    setCelebrate(true);
  }, [loading, today.length, user]);

  const isCelebrant = !!user && today.some((p) => p.id === user.uid);
  const firstName = (profile?.name ?? profile?.email ?? "").split(" ")[0] || null;

  return (
    <>
      {celebrate && (
        <BirthdayCelebration celebrantName={isCelebrant ? firstName : null} />
      )}

      <section className="rounded-xl border border-border bg-card p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-2">
          <Cake className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg text-foreground">Aniversariantes</h2>
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-lg bg-muted/40" />
        ) : today.length === 0 && upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum aniversário cadastrado ainda.{" "}
            <Link to="/perfil" className="story-link text-primary">
              Preencha o seu no perfil
            </Link>
            .
          </p>
        ) : (
          <>
            {today.length > 0 && (
              <div className="cards-visuals-group mb-2 space-y-3">
                {today.map((person) => (
                  <div key={person.id} className="flex items-center gap-3">
                    <Avatar person={person} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{person.name}</p>
                      <span className="mt-0.5 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                        🎉 Aniversário
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {upcoming.length > 0 && (
              <>
                <p className={`boarding-label mb-3 ${today.length > 0 ? "mt-5" : ""}`}>
                  Próximos 15 dias
                </p>
                <ul className="space-y-3">
                  {upcoming.map((person) => (
                    <li key={`${person.id}-${person.daysUntil}`} className="flex items-center gap-3">
                      <Avatar person={person} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{person.name}</p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatBirthday(person.date.day, person.date.month)}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
