import { z } from "zod";

export type MetaStatus = "nao_iniciado" | "em_andamento" | "concluido";

export const META_STATUS_LABEL: Record<MetaStatus, string> = {
  nao_iniciado: "Não iniciado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
};

export const META_STATUS_BADGE: Record<MetaStatus, string> = {
  nao_iniciado: "bg-muted text-muted-foreground",
  em_andamento: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  concluido: "bg-primary/15 text-primary",
};

export type Pdi = {
  id: string;
  userId: string;
  titulo: string;
  descricao: string;
  comentariosColaborador: string;
  cicloInicio: string | null;
  cicloFim: string | null;
  createdBy: string;
  createdByName: string | null;
  createdAt?: { seconds: number } | null;
};

/** Formata "2026-03-15" como "15/03/2026". */
export const formatCycleDate = (value?: string | null) => {
  if (!value) return null;
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
};

export const formatCycleRange = (inicio?: string | null, fim?: string | null) => {
  const start = formatCycleDate(inicio);
  const end = formatCycleDate(fim);
  if (start && end) return `${start} — ${end}`;
  return start ?? end ?? null;
};


export type Meta = {
  id: string;
  titulo: string;
  descricao: string;
  status: MetaStatus;
  anotacoesAcompanhamento: string;
  linkEvidencia: string;
  prazo?: string | null;
};

export const pdiSchema = z.object({
  titulo: z.string().trim().min(1, "Informe o título").max(120, "Máximo de 120 caracteres"),
  descricao: z.string().trim().max(2000, "Máximo de 2000 caracteres").default(""),
});

export const metaSchema = z.object({
  titulo: z.string().trim().min(1, "Informe o título da meta").max(160),
  descricao: z.string().trim().max(2000).default(""),
  prazo: z.string().trim().max(40).optional().default(""),
});

export const isValidUrl = (value: string) => {
  if (!value.trim()) return true;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};
