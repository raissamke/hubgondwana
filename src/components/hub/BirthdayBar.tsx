import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

const BIRTHDAY_CALENDAR_ID =
  "cXVpczdkYmhmcXFraHFhZmkzM3RsODkyMzRAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ";

type BirthdayEntry = {
  id: string;
  name: string;
  date: Date;
  daysUntil: number;
};

function formatBirthdayDate(date: Date): string {
  const months = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez",
  ];
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

export function BirthdayBar() {
  const { profile } = useAuth();
  const accessToken = profile?.accessToken;
  const [birthdays, setBirthdays] = useState<BirthdayEntry[]>([]);

  useEffect(() => {
    if (!accessToken) return;

    const now = new Date();
    const timeMin = now.toISOString();
    const future = new Date();
    future.setDate(future.getDate() + 30);
    const timeMax = future.toISOString();

    fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        BIRTHDAY_CALENDAR_ID,
      )}/events?singleEvents=true&orderBy=startTime&timeMin=${timeMin}&timeMax=${timeMax}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.items) return;
        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const entries: BirthdayEntry[] = data.items.map((item: any) => {
          const dateStr = item.start?.date || item.start?.dateTime || "";
          const eventDate = new Date(dateStr);
          const eventMidnight = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
          const diff = Math.round((eventMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));

          return {
            id: item.id,
            name: (item.summary || "").replace(/('s birthday|aniversário de)/gi, "").trim(),
            date: eventDate,
            daysUntil: Math.max(0, diff),
          };
        });

        entries.sort((a, b) => a.daysUntil - b.daysUntil);
        setBirthdays(entries);
      })
      .catch(() => {});
  }, [accessToken]);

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
        {birthdays.map((entry) => {
          const isToday = entry.daysUntil === 0;
          return (
            <div
              key={entry.id}
              className={`flex min-w-[160px] shrink-0 flex-col items-center gap-2 rounded-xl border p-4 transition-all duration-200 ${
                isToday
                  ? "border-primary/40 bg-primary/5 shadow-glow"
                  : "border-border bg-card"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-primary/10 font-display text-sm text-primary">
                {(entry.name[0] || "?").toUpperCase()}
              </div>
              <p className="text-center text-sm font-semibold text-foreground">
                {entry.name.split(" ")[0]}
              </p>
              <p className="boarding-label">
                {formatBirthdayDate(entry.date)}
              </p>
              {isToday ? (
                <span className="text-xs font-semibold text-primary">
                  🎉 Hoje é o dia!
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Faltam {entry.daysUntil} dia{entry.daysUntil > 1 ? "s" : ""}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
