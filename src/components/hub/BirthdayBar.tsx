import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";

type BirthdayUser = {
  id: string;
  name: string;
  photoURL: string | null;
  birthday: string; // YYYY-MM-DD
};

function daysUntilBirthday(birthday: string): number {
  const today = new Date();
  const [, month, day] = birthday.split("-").map(Number);
  const thisYear = today.getFullYear();

  let next = new Date(thisYear, month - 1, day);
  // normalize today to midnight
  const todayMidnight = new Date(thisYear, today.getMonth(), today.getDate());

  if (next < todayMidnight) {
    next = new Date(thisYear + 1, month - 1, day);
  }

  const diff = next.getTime() - todayMidnight.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

function formatBirthdayDate(birthday: string): string {
  const [, month, day] = birthday.split("-").map(Number);
  const months = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
  ];
  return `${day} ${months[month - 1]}`;
}

type BirthdayEntry = BirthdayUser & { daysUntil: number };

export function BirthdayBar() {
  const [birthdays, setBirthdays] = useState<BirthdayEntry[]>([]);

  useEffect(() => {
    return onSnapshot(collection(firebaseDb, "users"), (snap) => {
      const users: BirthdayUser[] = [];
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.birthday && typeof data.birthday === "string") {
          users.push({
            id: d.id,
            name: data.name || "Sem nome",
            photoURL: data.photoURL || data.avatarUrl || null,
            birthday: data.birthday,
          });
        }
      });

      const upcoming = users
        .map((u) => ({ ...u, daysUntil: daysUntilBirthday(u.birthday) }))
        .filter((u) => u.daysUntil <= 30)
        .sort((a, b) => a.daysUntil - b.daysUntil);

      setBirthdays(upcoming);
    });
  }, []);

  if (birthdays.length === 0) return null;

  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.15s" }}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-2xl text-foreground">
          🎂 Próximos Aniversários
        </h2>
        <p className="boarding-label hidden sm:block">Celebrações</p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin">
        {birthdays.map((user) => {
          const isToday = user.daysUntil === 0;
          return (
            <div
              key={user.id}
              className={`flex min-w-[160px] shrink-0 flex-col items-center gap-2 rounded-xl border p-4 transition-all duration-200 ${
                isToday
                  ? "border-primary/40 bg-primary/5 shadow-glow"
                  : "border-border bg-card"
              }`}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  className="h-12 w-12 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-primary/10 font-display text-sm text-primary">
                  {(user.name[0] || "?").toUpperCase()}
                </div>
              )}
              <p className="text-center text-sm font-semibold text-foreground">
                {user.name.split(" ")[0]}
              </p>
              <p className="boarding-label">
                {formatBirthdayDate(user.birthday)}
              </p>
              {isToday ? (
                <span className="text-xs font-semibold text-primary">
                  🎉 Hoje é o dia!
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Faltam {user.daysUntil} dia{user.daysUntil > 1 ? "s" : ""}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
