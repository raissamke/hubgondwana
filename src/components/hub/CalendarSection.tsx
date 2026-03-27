import { useCallback, useEffect, useState } from "react";
import { ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const DAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type CalendarEvent = {
  id: string;
  summary: string;
  start: string; // ISO datetime or date
  end: string;
};

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function formatTime(isoString: string): string {
  if (!isoString.includes("T")) return "Dia inteiro";
  const d = new Date(isoString);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function CalendarSection() {
  const { profile } = useAuth();
  const accessToken = profile?.accessToken;

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!accessToken) return;
    const timeMin = new Date(currentYear, currentMonth, 1).toISOString();
    const timeMax = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59).toISOString();

    try {
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${timeMin}&timeMax=${timeMax}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!res.ok) return;
      const data = await res.json();
      const items: CalendarEvent[] = (data.items || []).map((item: any) => ({
        id: item.id,
        summary: item.summary || "Sem título",
        start: item.start?.dateTime || item.start?.date || "",
        end: item.end?.dateTime || item.end?.date || "",
      }));
      setEvents(items);
    } catch {
      // silently fail
    }
  }, [accessToken, currentMonth, currentYear]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

  const isTodayDate = (day: number) =>
    day === today.getDate() &&
    currentMonth === today.getMonth() &&
    currentYear === today.getFullYear();

  const eventsForDay = (day: number) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return events.filter((e) => e.start.startsWith(dateStr));
  };

  const hasEvents = (day: number) => eventsForDay(day).length > 0;

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
    setSelectedDay(null);
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
    setSelectedDay(null);
  };

  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const selectedEvents = selectedDay ? eventsForDay(selectedDay) : [];

  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-2xl text-foreground">
          🗓 Agenda da Equipe
        </h2>
        <p className="boarding-label hidden sm:block">Calendário Operacional</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        {/* Month Navigation */}
        <div className="mb-4 flex items-center justify-between">
          <Button size="sm" variant="ghost" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h3 className="font-display text-lg text-foreground">
            {MONTH_NAMES[currentMonth]} {currentYear}
          </h3>
          <Button size="sm" variant="ghost" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {DAY_NAMES.map((d) => (
            <div key={d} className="boarding-label py-2">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {blanks.map((b) => (
            <div key={`blank-${b}`} className="aspect-square" />
          ))}
          {days.map((day) => {
            const dayEvents = eventsForDay(day);
            const dayHasEvents = dayEvents.length > 0;
            const isSelected = selectedDay === day;

            const cell = (
              <button
                key={day}
                onClick={() => setSelectedDay(isSelected ? null : day)}
                className={`relative flex aspect-square items-center justify-center rounded-lg text-sm transition-all duration-200 ${
                  isTodayDate(day)
                    ? "bg-primary font-bold text-primary-foreground shadow-glow"
                    : isSelected
                      ? "bg-accent font-semibold text-foreground"
                      : "text-foreground hover:bg-muted/50"
                }`}
              >
                {day}
                {dayHasEvents && (
                  <span className="absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-primary" />
                )}
              </button>
            );

            if (dayHasEvents && !isSelected) {
              return (
                <Tooltip key={day}>
                  <TooltipTrigger asChild>{cell}</TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[220px] text-xs">
                    {dayEvents.slice(0, 3).map((e) => (
                      <div key={e.id}>
                        <span className="font-semibold">{e.summary}</span>
                        <span className="ml-1 text-muted-foreground">{formatTime(e.start)}</span>
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-muted-foreground">+{dayEvents.length - 3} mais</div>
                    )}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return cell;
          })}
        </div>

        {/* Selected day events */}
        {selectedDay !== null && (
          <div className="mt-4 border-t border-border pt-4">
            <h4 className="mb-2 text-sm font-semibold text-foreground">
              Eventos em {selectedDay}/{currentMonth + 1}
            </h4>
            {selectedEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum evento neste dia.</p>
            ) : (
              <div className="space-y-2">
                {selectedEvents.map((e) => (
                  <div key={e.id} className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2 text-sm">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <span className="font-medium text-foreground">{e.summary}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{formatTime(e.start)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* No token notice */}
        {!accessToken && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Faça login novamente para ver seus eventos do Google Calendar.
          </p>
        )}

        {/* Open Google Calendar */}
        <div className="mt-4 flex justify-center border-t border-border pt-4">
          <Button asChild variant="outline" size="sm">
            <a
              href="https://calendar.google.com/calendar/u/0"
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="h-4 w-4" />
              Abrir no Google Calendar
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
