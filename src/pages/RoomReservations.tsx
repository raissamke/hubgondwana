import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
} from "firebase/firestore";

import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type RoomId = "sala-1-andar" | "sala-terreo";

type Reservation = {
  id: string;
  roomId: RoomId;
  title: string;
  userName: string;
  userId: string;
  startISO: string;
  durationMin: number;
};

const ROOMS: { id: RoomId; label: string; color: string; bg: string; border: string }[] = [
  {
    id: "sala-1-andar",
    label: "Sala | 1º andar",
    color: "hsl(212 90% 45%)",
    bg: "hsl(212 90% 45% / 0.18)",
    border: "hsl(212 90% 45%)",
  },
  {
    id: "sala-terreo",
    label: "Sala | Térreo",
    color: "hsl(20 85% 50%)",
    bg: "hsl(20 85% 50% / 0.18)",
    border: "hsl(20 85% 50%)",
  },
];

const DAY_NAMES = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const HOURS = Array.from({ length: 8 }, (_, i) => 9 + i); // 9..16 (slot 16-17)
const SLOT_HEIGHT = 56; // px per hour
const DURATIONS = [
  { value: 30, label: "30 minutos" },
  { value: 60, label: "1 hora" },
  { value: 90, label: "1h30" },
  { value: 120, label: "2 horas" },
];

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function fmtDayHeader(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function overlaps(aStart: Date, aDur: number, bStart: Date, bDur: number): boolean {
  const aEnd = new Date(aStart.getTime() + aDur * 60000);
  const bEnd = new Date(bStart.getTime() + bDur * 60000);
  return aStart < bEnd && bStart < aEnd;
}

export default function RoomReservations() {
  const { profile, user } = useAuth();
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    roomId: ROOMS[0].id as RoomId,
    duration: 60,
    title: "",
    date: new Date().toISOString().slice(0, 10),
    time: "09:00",
  });

  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(firebaseDb, "roomReservations"),
      (snap) => {
        const items: Reservation[] = snap.docs.map((d) => {
          const data = d.data() as Omit<Reservation, "id">;
          return { id: d.id, ...data };
        });
        setReservations(items);
      },
      (err) => {
        console.error("[reservations] snapshot error", err);
        toast({ title: "Erro ao carregar reservas", description: err.message, variant: "destructive" });
      },
    );
    return unsub;
  }, []);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const today = new Date();

  const weekLabel = `${weekStart.getDate()} ${MONTH_NAMES[weekStart.getMonth()].slice(0, 3)} — ${addDays(weekStart, 6).getDate()} ${MONTH_NAMES[addDays(weekStart, 6).getMonth()].slice(0, 3)} ${weekStart.getFullYear()}`;

  function handleReserve() {
    if (!user || !profile) {
      toast({ title: "Faça login para reservar", variant: "destructive" });
      return;
    }
    if (!form.title.trim()) {
      toast({ title: "Informe o nome da reserva", variant: "destructive" });
      return;
    }
    const [y, m, d] = form.date.split("-").map(Number);
    const [hh, mm] = form.time.split(":").map(Number);
    const start = new Date(y, m - 1, d, hh, mm, 0, 0);
    const endHour = start.getHours() + form.duration / 60;
    if (start.getHours() < 9 || endHour > 17) {
      toast({ title: "Horário deve ser entre 9h e 17h", variant: "destructive" });
      return;
    }
    // conflict check
    const conflict = reservations.some(
      (r) => r.roomId === form.roomId && overlaps(start, form.duration, new Date(r.startISO), r.durationMin),
    );
    if (conflict) {
      toast({ title: "Horário já reservado nesta sala", variant: "destructive" });
      return;
    }

    void addDoc(collection(firebaseDb, "roomReservations"), {
      roomId: form.roomId,
      title: form.title.trim(),
      userName: profile.name ?? profile.email ?? "Colaborador",
      userId: user.uid,
      startISO: start.toISOString(),
      durationMin: form.duration,
    }).then(() => {
      toast({ title: "Sala reservada com sucesso!" });
      setDialogOpen(false);
      setForm((f) => ({ ...f, title: "" }));
    }).catch((err) => {
      console.error("[reservations] addDoc error", err);
      toast({ title: "Erro ao reservar", description: err?.message ?? "Tente novamente", variant: "destructive" });
    });
  }

  function handleDelete(r: Reservation) {
    if (!user || r.userId !== user.uid) return;
    void deleteDoc(doc(firebaseDb, "roomReservations", r.id))
      .then(() => toast({ title: "Reserva cancelada" }))
      .catch((err) => {
        console.error("[reservations] delete error", err);
        toast({ title: "Erro ao cancelar", description: err?.message ?? "Tente novamente", variant: "destructive" });
      });
  }

  const [confirmDelete, setConfirmDelete] = useState<Reservation | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-6xl space-y-6 py-8 pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="boarding-label">Terminal · Operações</p>
            <h1 className="font-display text-3xl text-foreground">🚪 Reserva | Salas</h1>
            <p className="text-sm text-muted-foreground">
              Reserve as salas de reunião entre 9h e 17h. Disponível para toda a tripulação.
            </p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4" />
                Reservar sala
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova reserva</DialogTitle>
                <DialogDescription>Escolha a sala, o horário e a duração.</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Sala</Label>
                  <Select
                    value={form.roomId}
                    onValueChange={(v) => setForm((f) => ({ ...f, roomId: v as RoomId }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ROOMS.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          <span className="inline-flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ background: r.color }} />
                            {r.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Data</Label>
                    <Input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Início</Label>
                    <Input
                      type="time"
                      min="09:00"
                      max="16:30"
                      step={1800}
                      value={form.time}
                      onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Duração</Label>
                  <Select
                    value={String(form.duration)}
                    onValueChange={(v) => setForm((f) => ({ ...f, duration: Number(v) }))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DURATIONS.map((d) => (
                        <SelectItem key={d.value} value={String(d.value)}>{d.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Nome da reserva</Label>
                  <Input
                    placeholder="Ex.: Alinhamento Marketing"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    maxLength={80}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                <Button onClick={handleReserve}>Confirmar reserva</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card px-4 py-3">
          {ROOMS.map((r) => (
            <div key={r.id} className="flex items-center gap-2 text-sm text-foreground">
              <span className="h-3 w-3 rounded-full" style={{ background: r.color }} />
              {r.label}
            </div>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setWeekStart(addDays(weekStart, -7))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[200px] text-center text-sm font-medium text-foreground">
              {weekLabel}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setWeekStart(addDays(weekStart, 7))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setWeekStart(startOfWeek(new Date()))}>
              Hoje
            </Button>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <div className="min-w-[820px]">
            {/* header */}
            <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border">
              <div />
              {days.map((d, i) => {
                const isToday = isSameDay(d, today);
                return (
                  <div
                    key={i}
                    className={`border-l border-border py-2 text-center ${isToday ? "bg-primary/10" : ""}`}
                  >
                    <div className="boarding-label">{DAY_NAMES[i]}</div>
                    <div className={`text-sm font-semibold ${isToday ? "text-primary" : "text-foreground"}`}>
                      {fmtDayHeader(d)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* body */}
            <div className="grid grid-cols-[60px_repeat(7,1fr)]">
              {/* hour column */}
              <div>
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="flex items-start justify-end border-b border-border px-2 pt-1 text-xs text-muted-foreground"
                    style={{ height: SLOT_HEIGHT }}
                  >
                    {String(h).padStart(2, "0")}:00
                  </div>
                ))}
                <div
                  className="flex items-start justify-end px-2 pt-1 text-xs text-muted-foreground"
                  style={{ height: 0 }}
                >
                  17:00
                </div>
              </div>

              {days.map((d, i) => {
                const dayReservations = reservations
                  .map((r) => ({ ...r, start: new Date(r.startISO) }))
                  .filter((r) => isSameDay(r.start, d));

                return (
                  <div
                    key={i}
                    className="relative border-l border-border"
                    style={{ height: SLOT_HEIGHT * HOURS.length }}
                  >
                    {HOURS.map((h) => (
                      <div
                        key={h}
                        className="border-b border-border/60"
                        style={{ height: SLOT_HEIGHT }}
                      />
                    ))}

                    {dayReservations.map((r) => {
                      const room = ROOMS.find((x) => x.id === r.roomId)!;
                      const hours = r.start.getHours() + r.start.getMinutes() / 60;
                      const top = (hours - 9) * SLOT_HEIGHT;
                      const height = (r.durationMin / 60) * SLOT_HEIGHT;
                      const mine = user?.uid === r.userId;
                      const isFirst = r.roomId === ROOMS[0].id;
                      return (
                        <button
                          type="button"
                          key={r.id}
                          onClick={() => mine && setConfirmDelete(r)}
                          disabled={!mine}
                          className={`group absolute overflow-hidden rounded-md border-l-4 px-2 py-1 text-left text-[11px] shadow-sm transition-all hover:shadow-md ${mine ? "cursor-pointer hover:brightness-110" : "cursor-default"}`}
                          style={{
                            top,
                            height: Math.max(height - 2, 22),
                            left: isFirst ? "4%" : "52%",
                            width: "44%",
                            background: room.bg,
                            borderLeftColor: room.border,
                            color: "hsl(var(--foreground))",
                          }}
                          title={mine ? `Clique para cancelar · ${r.title}` : `${room.label} · ${r.title} · ${r.userName}`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{r.title}</p>
                              <p className="truncate text-[10px] opacity-80">{r.userName}</p>
                            </div>
                            {mine && <Trash2 className="h-3 w-3 opacity-60 group-hover:opacity-100" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar reserva?</AlertDialogTitle>
              <AlertDialogDescription>
                {confirmDelete && `Tem certeza que deseja cancelar a reserva "${confirmDelete.title}"? Essa ação não pode ser desfeita.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Manter reserva</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (confirmDelete) handleDelete(confirmDelete);
                  setConfirmDelete(null);
                }}
              >
                Sim, cancelar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}
