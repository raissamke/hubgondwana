import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, ChevronLeft, ChevronRight, MapPin, Clock as ClockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const DAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type CalendarEvent = {
  id: string;
  summary: string;
  start: string;
  end: string;
  location?: string;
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

function formatDayLabel(day: number, month: number, year: number): string {
  const d = new Date(year, month, day);
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

export function CalendarSection() {
    const { profile, refreshAccessToken } = useAuth();

  const accessToken = profile?.accessToken;

  // Evita tentar renovar em loop: só tenta uma vez por token que falhou.
  const attemptedRefreshForToken = useRef<string | null>(null);

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(today.getDate());
  const [tokenExpired, setTokenExpired] = useState(false);
  const [fetchFailed, setFetchFailed] = useState(false);

  const fetchEvents = useCallback(async () => {
    if (!accessToken) return;
    const timeMin = new Date(currentYear, currentMonth, 1).toISOString();
    const timeMax = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59).toISOString();

    try {
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${timeMin}&timeMax=${timeMax}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!res.ok) {
        // 401/403 normalmente significa token expirado (dura ~1h). Antes de
        // exibir o aviso de "faça login novamente", tentamos uma renovação
        // silenciosa; se ela conseguir um token novo, o efeito abaixo refaz
        // essa busca automaticamente.
        const isAuthError = res.status === 401 || res.status === 403;
        setTokenExpired(isAuthError);
        setFetchFailed(true);
        if (isAuthError && attemptedRefreshForToken.current !== accessToken) {
          attemptedRefreshForToken.current = accessToken;
          void refreshAccessToken();
        }
        return;
      }
      setTokenExpired(false);
      setFetchFailed(false);
      const data = await res.json();
      const items: CalendarEvent[] = (data.items || []).map((item: any) => ({
        id: item.id,
        summary: item.summary || "Sem título",
        start: item.start?.dateTime || item.start?.date || "",
        end: item.end?.dateTime || item.end?.date || "",
        location: item.location || undefined,
      }));
      setEvents(items);
    } catch {
      setFetchFailed(true);
    }
  }, [accessToken, currentMonth, currentYear, refreshAccessToken]);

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
        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Calendar – 70% */}
          <div className="min-w-0 flex-[7]">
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
          </div>

          {/* Side Panel – 30% */}
          <div className="flex-[3] rounded-lg border border-border bg-muted/30 p-4 lg:min-h-[340px]">
            <h4 className="mb-1 flex items-center gap-1.5 text-sm font-bold text-foreground">
              📍 Programação do Dia
            </h4>
            {selectedDay ? (
              <>
                <p className="mb-3 text-xs capitalize text-muted-foreground">
                  {formatDayLabel(selectedDay, currentMonth, currentYear)}
                </p>
                {selectedEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum compromisso programado para este dia.
                  </p>
                ) : (
                  <ScrollArea className="max-h-[260px]">
                    <div className="space-y-2 pr-2">
                      {selectedEvents.map((e) => (
                        <div
                          key={e.id}
                          className="rounded-lg border border-border bg-card px-3 py-2 transition-colors"
                        >
                          <p className="text-sm font-medium text-foreground">{e.summary}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <ClockIcon className="h-3 w-3" />
                              {formatTime(e.start)}
                            </span>
                            {e.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                <span className="line-clamp-1">{e.location}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Selecione um dia para ver a programação.
              </p>
            )}
          </div>
        </div>

        {/* No token / expired token notice */}
        {!accessToken && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Faça login novamente para ver seus eventos do Google Calendar.
          </p>
        )}
        {accessToken && tokenExpired && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Sua sessão do Google Calendar expirou. Saia e faça login novamente para atualizar os eventos.
          </p>
        )}
        {accessToken && fetchFailed && !tokenExpired && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Não foi possível carregar os eventos agora. Tente novamente em instantes.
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
