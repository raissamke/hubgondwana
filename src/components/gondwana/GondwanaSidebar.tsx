import {
  CheckCircle2,
  LockKeyhole,
  PlayCircle,
} from "lucide-react";

import { firstLesson, type FlattenedLesson, type Module } from "./gondwana-data";

type GondwanaSidebarProps = {
  modules: Module[];
  lessonsById: Map<string, FlattenedLesson>;
  completedLessonSet: Set<string>;
  activeLessonId: string;
  progressPercentage: number;
  isUnlocked: (lessonIndex: number) => boolean;
  onLessonSelect: (lessonId: string, lessonIndex: number) => void;
};

export function GondwanaSidebar({
  modules,
  lessonsById,
  completedLessonSet,
  activeLessonId,
  progressPercentage,
  isUnlocked,
  onLessonSelect,
}: GondwanaSidebarProps) {
  return (
    <aside className="gondwana-card p-4 sm:p-5 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="module-chip">Módulos</p>
          <h2 className="mt-4 font-display text-2xl">Seu mapa da trilha</h2>
        </div>
        <div className="rounded-xl border border-border bg-muted/50 px-3 py-2 text-right">
          <div className="boarding-label">Progresso</div>
          <div className="font-display text-lg text-foreground">{progressPercentage}%</div>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {modules.map((module) => {
          // Check if at least one lesson in this module is unlocked
          const isModuleAccessible = module.lessons.some((lesson) => {
            const meta = lessonsById.get(lesson.id) ?? firstLesson;
            return isUnlocked(meta.globalIndex);
          });

          return (
            <div
              key={module.id}
              className={`gondwana-card p-3 transition-all duration-300 ${
                !isModuleAccessible ? "opacity-40" : ""
              }`}
            >
              <div className="px-1 pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg">{module.title}</h3>
                  {!isModuleAccessible && (
                    <LockKeyhole className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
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
                      data-state={
                        lessonLocked
                          ? "locked"
                          : lessonCurrent
                            ? "current"
                            : lessonCompleted
                              ? "completed"
                              : "available"
                      }
                      disabled={lessonLocked}
                      onClick={() =>
                        onLessonSelect(lesson.id, lessonMeta.globalIndex)
                      }
                      type="button"
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${
                          lessonCompleted
                            ? "bg-success/15 text-success"
                            : lessonLocked
                              ? "bg-muted/40 text-muted-foreground"
                              : "bg-primary/10 text-primary"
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
                        <span className="block truncate font-semibold text-foreground">
                          {lesson.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {lesson.duration}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
