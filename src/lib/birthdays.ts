export const SAO_PAULO_TZ = "America/Sao_Paulo";

export const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
] as const;

export const MONTHS_SHORT = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
] as const;

export type CalendarDay = { year: number; month: number; day: number };

const isLeapYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** Quantidade de dias do mês. Fevereiro sempre aceita 29 no seletor de perfil. */
export function daysInMonth(month: number, year?: number): number {
  if (!month) return 31;
  if (month === 2) return year === undefined ? 29 : isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Data atual no fuso de São Paulo (nunca UTC). */
export function todayInSaoPaulo(): CalendarDay {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SAO_PAULO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [year, month, day] = parts.split("-").map(Number);
  return { year, month, day };
}

/** Soma dias a uma data de calendário, sem depender de fuso. */
export function addDays(base: CalendarDay, offset: number): CalendarDay {
  const d = new Date(Date.UTC(base.year, base.month - 1, base.day));
  d.setUTCDate(d.getUTCDate() + offset);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/**
 * Dia em que o aniversário é celebrado em um determinado ano.
 * 29/02 vira 28/02 em anos não bissextos.
 */
export function celebratedDay(day: number, month: number, year: number): number {
  if (month === 2 && day === 29 && !isLeapYear(year)) return 28;
  return day;
}

export function matchesDate(
  day: number,
  month: number,
  date: CalendarDay,
): boolean {
  return month === date.month && celebratedDay(day, month, date.year) === date.day;
}

export function formatBirthday(day: number, month: number): string {
  return `${String(day).padStart(2, "0")} ${MONTHS_SHORT[month - 1] ?? ""}`;
}

export type BirthdayPerson = {
  id: string;
  name: string;
  avatarUrl: string;
  day: number;
  month: number;
};

export type BirthdayBuckets = {
  today: BirthdayPerson[];
  upcoming: (BirthdayPerson & { daysUntil: number; date: CalendarDay })[];
};

/**
 * Separa aniversariantes de hoje e dos próximos 15 dias, percorrendo o
 * calendário dia a dia (funciona na virada de dezembro para janeiro).
 */
export function bucketBirthdays(
  people: BirthdayPerson[],
  today: CalendarDay = todayInSaoPaulo(),
): BirthdayBuckets {
  const todayList: BirthdayPerson[] = [];
  const upcoming: BirthdayBuckets["upcoming"] = [];

  for (let offset = 0; offset <= 15; offset += 1) {
    const date = addDays(today, offset);
    people.forEach((person) => {
      if (!matchesDate(person.day, person.month, date)) return;
      if (offset === 0) todayList.push(person);
      else upcoming.push({ ...person, daysUntil: offset, date });
    });
  }

  return { today: todayList, upcoming };
}
