import {
  CheckCircle2,
  LockKeyhole,
  LogOut,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

import { firstLesson, type FlattenedLesson, type Module } from "./gondwana-data";

type GondwanaSidebarProps = {
  modules: Module[];
  lessonsById: Map<string, FlattenedLesson>;
  completedLessonSet: Set<string>;
  activeLessonId: string;
  progressPercentage: number;
  profileName: string;
  profileEmail: string | null;
  isUnlocked: (lessonIndex: number) => boolean;
  onLessonSelect: (lessonId: string, lessonIndex: number) => void;
  onSignOut: () => void;
};

const ADMIN_EMAIL = "marketing@gondwanabrasil.com.br";

export function GondwanaSidebar({
  modules,
  lessonsById,
  completedLessonSet,
  activeLessonId,
  progressPercentage,
  profileName,
  profileEmail,
  isUnlocked,
  onLessonSelect,
  onSignOut,
}: GondwanaSidebarProps) {
  const isAdmin = profileEmail === ADMIN_EMAIL;
  return (
    <aside className="gondwana-card p-4 sm:p-5 lg:sticky lg:top-6 lg:h-[calc(100vh-5rem)] lg:overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="module-chip">Módulos</p>
          <h2 className="mt-4 font-display text-2xl">Seu mapa da trilha</h2>
        </div>
        <div className="rounded-2xl border border-border/70 bg-accent/60 px-3 py-2 text-right">
          <div className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Progresso</div>
          <div className="font-display text-lg">{progressPercentage}%</div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/25 px-3 py-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Conectado</p>
          <p className="truncate text-sm font-medium text-foreground">{profileName}</p>
        </div>
        <Button size="sm" type="button" variant="outline" onClick={onSignOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>

      {isAdmin && (
        <Link
          to="/admin"
          className="mt-4 flex items-center gap-2 rounded-2xl border border-border/70 bg-accent/60 px-3 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
        >
          <ShieldCheck className="h-4 w-4" />
          Painel Admin
        </Link>
      )}

      <div className="mt-6 space-y-5">
        {modules.map((module) => (
          <div key={module.id} className="gondwana-card p-3">
            <div className="px-1 pb-3">
              <h3 className="font-display text-lg">{module.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{module.summary}</p>
            </div>
            <div className="space-y-2">
              {module.lessons.map((lesson) => {
                const lessonMeta = lessonsById.get(lesson.id) ?? firstLesson;
                const lessonCompleted = completedLessonSet.has(lesson.id);
                const lessonLocked = !isUnlocked(lessonMeta.globalIndex);
                const lessonCurrent = activeLessonId === lesson.id;

                return (
                  <button
                    key={lesson.id}
                    className="lesson-row"
                    data-state={lessonLocked ? "locked" : lessonCurrent ? "current" : lessonCompleted ? "completed" : "available"}
                    disabled={lessonLocked}
                    onClick={() => onLessonSelect(lesson.id, lessonMeta.globalIndex)}
                    type="button"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border/70 ${
                        lessonCompleted
                          ? "bg-success/15 text-success"
                          : lessonLocked
                            ? "bg-accent/40 text-muted-foreground"
                            : "bg-accent/70 text-foreground"
                      }`}
                    >
                      {lessonCompleted ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : lessonLocked ? (
                        <LockKeyhole className="h-5 w-5" />
                      ) : (
                        <PlayCircle className="h-5 w-5" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{lesson.title}</span>
                      <span className="block text-xs text-muted-foreground">{lesson.duration}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
