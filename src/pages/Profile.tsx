import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Pencil, Save, X } from "lucide-react";
import { daysInMonth, formatBirthday, MONTHS } from "@/lib/birthdays";
import {
  DEPARTMENTS,
  PROFILE_FIELDS,
  emptyProfile,
  type TextProfileField,
  type UserProfile,
} from "@/lib/profile";

export default function Profile() {
  const { userId } = useParams<{ userId: string }>();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const targetId = userId || user?.uid;
  const isOwnProfile = targetId === user?.uid;
  // Admin pode editar o perfil de qualquer pessoa, não só o próprio — as
  // regras do Firestore já liberam essa escrita para admin, então aqui é só
  // desbloquear o botão e o formulário na tela.
  const canEdit = isOwnProfile || isAdmin;

  const [profile, setProfile] = useState(emptyProfile);
  const [displayName, setDisplayName] = useState("");
  const [draftName, setDraftName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!targetId) return;

    const load = async () => {
      setLoading(true);
      try {
        const snap = await getDoc(doc(firebaseDb, "users", targetId));
        if (snap.exists()) {
          const data = snap.data();
          setDisplayName(data.name || "");
          setDraftName(data.name || "");
          setEmail(data.email || "");
          setAvatarUrl(data.photoURL || data.avatarUrl || "");
          const stored = (data.profile ?? {}) as Partial<Record<string, unknown>>;
          const p: UserProfile = { ...emptyProfile };
          for (const field of PROFILE_FIELDS) {
            const value = stored[field.key];
            if (typeof value === "string" && value) {
              // department é um union de strings; o cast é seguro pois só gravamos valores válidos
              (p as Record<string, unknown>)[field.key] = value;
            }
          }
          if (typeof stored.dia_aniversario === "number") p.dia_aniversario = stored.dia_aniversario;
          if (typeof stored.mes_aniversario === "number") p.mes_aniversario = stored.mes_aniversario;
          if (typeof stored.mostrar_aniversario === "boolean") {
            p.mostrar_aniversario = stored.mostrar_aniversario;
          }
          if (typeof stored.photoURL === "string" && stored.photoURL) p.photoURL = stored.photoURL;
          if (!p.photoURL && (data.photoURL || data.avatarUrl)) {
            p.photoURL = data.photoURL || data.avatarUrl || "";
          }
          setProfile(p);
          setDraft(p);
        }

      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [targetId]);

  const handleSave = async () => {
    if (!user || !canEdit || !targetId) return;
    setSaving(true);
    try {
      const ref = doc(firebaseDb, "users", targetId);
      // Nome nunca fica em branco: se a pessoa apagar tudo e salvar, mantém
      // o nome anterior em vez de gravar uma string vazia.
      const trimmedName = draftName.trim();
      const nameToSave = trimmedName || displayName;
      await updateDoc(ref, { profile: draft, name: nameToSave });
      setProfile(draft);
      setDisplayName(nameToSave);
      setDraftName(nameToSave);
      setEditing(false);
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: TextProfileField, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const NO_VALUE = "__none__";
  const birthdayMonth = editing ? draft.mes_aniversario : profile.mes_aniversario;
  const birthdayDay = editing ? draft.dia_aniversario : profile.dia_aniversario;
  const availableDays = Array.from(
    { length: daysInMonth(draft.mes_aniversario ?? 0) },
    (_, i) => i + 1,
  );

  const setBirthdayMonth = (value: string) => {
    const month = value === NO_VALUE ? null : Number(value);
    setDraft((prev) => {
      const maxDay = month ? daysInMonth(month) : 31;
      return {
        ...prev,
        mes_aniversario: month,
        dia_aniversario:
          prev.dia_aniversario && prev.dia_aniversario > maxDay ? maxDay : prev.dia_aniversario,
      };
    });
  };

  const setBirthdayDay = (value: string) => {
    setDraft((prev) => ({
      ...prev,
      dia_aniversario: value === NO_VALUE ? null : Number(value),
    }));
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <HubNavbar />
        <div className="flex items-center justify-center py-32">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  const avatar = draft.photoURL || avatarUrl;
  const name = displayName || "Explorador";
  const nick = editing ? draft.nickname : profile.nickname;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-2xl py-8 pb-20">
        <Button variant="ghost" size="sm" className="mb-6 gap-1.5" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>

        {/* Header */}
        <div className="mb-8 flex items-center gap-5">
          {avatar ? (
            <img src={avatar} alt={name} className="h-20 w-20 rounded-full border-2 border-border object-cover shadow-md" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-border bg-primary/10 font-display text-2xl text-primary shadow-md">
              {name[0]?.toUpperCase()}
            </div>
          )}
          <div className="flex-1">
            {canEdit && editing ? (
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Seu nome"
                className="h-9 max-w-xs font-display text-lg"
              />
            ) : (
              <h1 className="font-display text-2xl text-foreground">{name}</h1>
            )}
            {nick && <p className="text-sm text-muted-foreground">"{nick}"</p>}
            {email && <p className="text-xs text-muted-foreground">{email}</p>}
            {(editing ? draft.department : profile.department) && (
              <span className="mt-1 inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-medium text-primary">
                {editing ? draft.department : profile.department}
              </span>
            )}
            {!isOwnProfile && editing && (
              <p className="mt-1 text-xs text-muted-foreground">
                Editando como admin o perfil de outra pessoa
              </p>
            )}
          </div>
          {canEdit && !editing && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Editar
            </Button>
          )}
          {canEdit && editing && (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setDraft(profile); setDraftName(displayName); setEditing(false); }}>
                <X className="h-4 w-4" />
              </Button>
              <Button size="sm" className="gap-1.5" onClick={() => void handleSave()} disabled={saving}>
                <Save className="h-3.5 w-3.5" /> {saving ? "Salvando…" : "Salvar"}
              </Button>
            </div>
          )}
        </div>

        {/* Fields */}
        <div className="space-y-5">
          {(editing || (birthdayDay && birthdayMonth)) && (
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-foreground">
                <span>🎂</span> Aniversário
              </label>

              {editing ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Select
                      value={draft.dia_aniversario ? String(draft.dia_aniversario) : NO_VALUE}
                      onValueChange={setBirthdayDay}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Dia" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        <SelectItem value={NO_VALUE}>Dia</SelectItem>
                        {availableDays.map((d) => (
                          <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={draft.mes_aniversario ? String(draft.mes_aniversario) : NO_VALUE}
                      onValueChange={setBirthdayMonth}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Mês" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        <SelectItem value={NO_VALUE}>Mês</SelectItem>
                        {MONTHS.map((m, i) => (
                          <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                    <span className="text-xs text-muted-foreground">
                      Mostrar meu aniversário no Hub
                    </span>
                    <Switch
                      checked={draft.mostrar_aniversario}
                      onCheckedChange={(checked) =>
                        setDraft((prev) => ({ ...prev, mostrar_aniversario: checked }))
                      }
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {formatBirthday(birthdayDay as number, birthdayMonth as number)}
                </p>
              )}
            </div>
          )}

          {PROFILE_FIELDS.map((field) => {
            const value = editing ? draft[field.key] : profile[field.key];

            if (!editing && !value) return null;

            return (
              <div key={field.key} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-foreground">
                  <span>{field.icon}</span> {field.label}
                </label>

                {editing ? (
                  field.type === "select" ? (
                    <Select value={draft[field.key]} onValueChange={(v) => updateField(field.key, v)}>
                      <SelectTrigger>
                        <SelectValue placeholder={field.placeholder} />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map((d) => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : field.type === "textarea" ? (
                    <Textarea
                      value={draft[field.key]}
                      onChange={(e) => updateField(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="min-h-[80px] resize-none"
                    />
                  ) : (
                    <Input
                      value={draft[field.key]}
                      onChange={(e) => updateField(field.key, e.target.value)}
                      placeholder={field.placeholder}
                    />
                  )
                ) : (
                  <p className="text-sm leading-relaxed text-muted-foreground">{value}</p>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
