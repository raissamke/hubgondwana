import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  LockKeyhole,
  PlayCircle,
} from "lucide-react";


import type { FlattenedLesson, Module } from "./gondwana-data";
import { ONBOARDING_STEPS } from "@/components/onboarding/onboarding-data";

type GondwanaSidebarProps = {
  modules: Module[];
  lessonsById: Map<string, FlattenedLesson>;
  completedLessonSet: Set<string>;
  activeLessonId: string;
  progressPercentage: number;
  isUnlocked: (lessonIndex: number) => boolean;
  onLessonSelect: (lessonId: string, lessonIndex: number) => void;
  onboardingProgress: Set<string>;
  isOnboardingComplete: boolean;
};

export function GondwanaSidebar({
  modules,
  lessonsById,
  completedLessonSet,
  activeLessonId,
  progressPercentage,
  isUnlocked,
  onLessonSelect,
  onboardingProgress,
  isOnboardingComplete,
}: GondwanaSidebarProps) {
  const navigate = useNavigate();
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});

  const activeLessonMeta = activeLessonId ? lessonsById.get(activeLessonId) : undefined;
  const activeModuleId = activeLessonMeta?.moduleId;

  useEffect(() => {
    if (activeModuleId) {
      setOpenModules((prev) => (prev[activeModuleId] ? prev : { ...prev, [activeModuleId]: true }));
    }
  }, [activeModuleId]);

  const toggleModule = (id: string) =>
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));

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
        {/* ── Onboarding | Novos Colaboradores ── */}
        <div className="gondwana-card p-3">
          <button
            type="button"
            onClick={() => toggleModule("__onboarding__")}
            className="flex w-full items-start justify-between gap-3 px-1 pb-3 text-left"
          >
            <div>
              <h3 className="font-display text-lg">Onboarding | Novos Colaboradores</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Acolhimento, cultura e embarque na jornada.
              </p>
            </div>
            <ChevronDown
              className={`mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform ${
                openModules["__onboarding__"] ? "rotate-180" : ""
              }`}
            />
          </button>
          {openModules["__onboarding__"] && (
            <div className="space-y-2">
              {ONBOARDING_STEPS.map((step) => {
                const stepDone = onboardingProgress.has(step.id);
                return (
                  <button
                    key={step.id}
                    className="lesson-row"
                    data-state={stepDone ? "completed" : "available"}
                    onClick={() => navigate("/onboarding", { state: { stepNumber: step.number } })}
                    type="button"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${
                        stepDone
                          ? "bg-success/15 text-success"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {stepDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <span className="text-base">{step.icon}</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-foreground">
                        {step.title}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        Passo {step.number}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>


        {/* ── Regular modules ── */}
        {modules.map((module) => {
          const isOpen = !!openModules[module.id];
          return (
          <div
            key={module.id}
            className="gondwana-card p-3 transition-all duration-300"
          >
            <button
              type="button"
              onClick={() => toggleModule(module.id)}
              className="flex w-full items-start justify-between gap-3 px-1 pb-3 text-left"
            >
              <div>
                <h3 className="font-display text-lg">{module.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{module.summary}</p>
              </div>
              <ChevronDown
                className={`mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
            <div className="space-y-2">
              {module.lessons.map((lesson) => {
                const lessonMeta = lessonsById.get(lesson.id);
                if (!lessonMeta) return null;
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
            )}
          </div>
          );
        })}

      </div>
    </aside>
  );
}
