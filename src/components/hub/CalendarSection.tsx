import { useState } from "react";
import { ExternalLink, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const GOOGLE_CALENDAR_URL =
  "https://calendar.google.com/calendar/u/0?cid=cXVpczdkYmhmcXFraHFhZmkzM3RsODkyMzRAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ";

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const DAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export function CalendarSection() {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const isToday = (day: number) =>
    day === today.getDate() &&
    currentMonth === today.getMonth() &&
    currentYear === today.getFullYear();

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const blanks = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-2xl text-foreground">
          🗓 Próximos Embarques
        </h2>
        <p className="boarding-label hidden sm:block">Calendário</p>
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
          {days.map((day) => (
            <div
              key={day}
              className={`flex aspect-square items-center justify-center rounded-lg text-sm transition-all duration-200 ${
                isToday(day)
                  ? "bg-primary font-bold text-primary-foreground shadow-glow"
                  : "text-foreground hover:bg-muted/50"
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Open Google Calendar */}
        <div className="mt-4 flex justify-center border-t border-border pt-4">
          <Button asChild variant="outline" size="sm">
            <a
              href={GOOGLE_CALENDAR_URL}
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
