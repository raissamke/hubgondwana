import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { doc, getDoc, updateDoc, setDoc } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Pencil, Save, X } from "lucide-react";
import { DEPARTMENTS, PROFILE_FIELDS, emptyProfile, type UserProfile } from "@/lib/profile";

export default function Profile() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isFirstAccess = searchParams.get("primeiroAcesso") === "1";


  const targetId = userId || user?.uid;
  const isOwnProfile = targetId === user?.uid;

  const [profile, setProfile] = useState<UserProfile>(emptyProfile);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<UserProfile>(emptyProfile);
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
          setEmail(data.email || "");
          setAvatarUrl(data.photoURL || data.avatarUrl || "");
          const p: UserProfile = { ...emptyProfile };
          for (const key of Object.keys(emptyProfile) as (keyof UserProfile)[]) {
            if (data.profile?.[key]) p[key] = data.profile[key];
          }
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

  useEffect(() => {
    if (isFirstAccess && isOwnProfile) setEditing(true);
  }, [isFirstAccess, isOwnProfile]);

  const handleSave = async () => {
    if (!user || !isOwnProfile) return;
    setSaving(true);
    try {
      const ref = doc(firebaseDb, "users", user.uid);
      await setDoc(
        ref,
        {
          profile: draft,
          profileCompleted: true,
          name: displayName || user.displayName || null,
          email: email || user.email || null,
          photoURL: draft.photoURL || avatarUrl || user.photoURL || null,
        },
        { merge: true },
      );
      setProfile(draft);
      setEditing(false);
      if (isFirstAccess) navigate("/hub", { replace: true });
    } catch (err) {
      console.error("Erro ao salvar perfil:", err);
      alert("Não foi possível salvar o perfil. Verifique sua conexão e tente novamente.");
    } finally {
      setSaving(false);
    }
  };


  const updateField = (key: keyof UserProfile, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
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
        {!isFirstAccess && (
          <Button variant="ghost" size="sm" className="mb-6 gap-1.5" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
        )}
        {isFirstAccess && (
          <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="boarding-label text-primary">Primeiro embarque</p>
            <h2 className="mt-1 font-display text-xl text-foreground">Complete seu perfil para decolar</h2>
            <p className="mt-1 text-sm text-muted-foreground">Preencha suas informações e salve para acessar o Gondwana Hub.</p>
          </div>
        )}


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
            <h1 className="font-display text-2xl text-foreground">{name}</h1>
            {nick && <p className="text-sm text-muted-foreground">"{nick}"</p>}
            {email && <p className="text-xs text-muted-foreground">{email}</p>}
            {(editing ? draft.department : profile.department) && (
              <span className="mt-1 inline-block rounded-full bg-primary/10 px-3 py-0.5 text-xs font-medium text-primary">
                {editing ? draft.department : profile.department}
              </span>
            )}
          </div>
          {isOwnProfile && !editing && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Editar
            </Button>
          )}
          {isOwnProfile && editing && (
            <div className="flex gap-2">
              {!isFirstAccess && (
                <Button size="sm" variant="ghost" onClick={() => { setDraft(profile); setEditing(false); }}>
                  <X className="h-4 w-4" />
                </Button>
              )}
              <Button size="sm" className="gap-1.5" onClick={() => void handleSave()} disabled={saving}>
                <Save className="h-3.5 w-3.5" /> {saving ? "Salvando…" : "Salvar"}
              </Button>

            </div>
          )}
        </div>

        {/* Fields */}
        <div className="space-y-5">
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
