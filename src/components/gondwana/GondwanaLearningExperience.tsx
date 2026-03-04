import { useMemo, useState, type MouseEvent } from "react";
import confetti from "canvas-confetti";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  LockKeyhole,
  PlayCircle,
  Sparkles,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

type Lesson = {
  id: string;
  title: string;
  description: string;
  material: string;
  duration: string;
};

type Module = {
  id: string;
  title: string;
  summary: string;
  lessons: Lesson[];
};

type FlattenedLesson = Lesson & {
  moduleId: string;
  moduleTitle: string;
  moduleSummary: string;
  globalIndex: number;
};

const modules: Module[] = [
  {
    id: "gondwana",
    title: "Gondwana Module",
    summary: "Culture, positioning, and the foundations of the journey.",
    lessons: [
      {
        id: "gondwana-vision",
        title: "Fundamentos Gondwana",
        description:
          "Understand the internal learning journey, the purpose of Gondwana, and the behavior expected throughout the platform.",
        material: "gondwana-fundamentos.pdf",
        duration: "08:32",
      },
      {
        id: "gondwana-playbook",
        title: "Narrativa e Proposta de Valor",
        description:
          "Learn how to present Gondwana with clarity, connect the core narrative to real scenarios, and strengthen the discovery conversation.",
        material: "gondwana-proposta-valor.pdf",
        duration: "12:18",
      },
    ],
  },
  {
    id: "tools",
    title: "Tools Module",
    summary: "Rituals, tooling, and operational fluency for daily execution.",
    lessons: [
      {
        id: "tools-stack",
        title: "Ferramentas Essenciais",
        description:
          "Map the internal toolkit, discover the ideal flow for each activity, and practice the fastest path for execution with confidence.",
        material: "ferramentas-essenciais.pdf",
        duration: "10:47",
      },
      {
        id: "tools-routine",
        title: "Mapa de Prospecção",
        description:
          "Build a repeatable prospecting routine, combine research with prioritization, and identify signals that raise conversion quality.",
        material: "mapa-de-prospeccao.pdf",
        duration: "09:56",
      },
    ],
  },
  {
    id: "sales",
    title: "Sales Module",
    summary: "Commercial cadence, objection handling, and closing confidence.",
    lessons: [
      {
        id: "sales-discovery",
        title: "Diagnóstico Comercial",
        description:
          "Use consultative questions, structure a stronger conversation, and surface the pains that move deals forward faster.",
        material: "diagnostico-comercial.pdf",
        duration: "13:05",
      },
      {
        id: "sales-final",
        title: "Fechamento e Próximos Passos",
        description:
          "Consolidate the learning path, lead the closing with confidence, and prepare the next stage of the customer journey.",
        material: "fechamento-e-proximos-passos.pdf",
        duration: "11:21",
      },
    ],
  },
];

const flattenedLessons: FlattenedLesson[] = modules.flatMap((module) =>
  module.lessons.map((lesson) => ({
    ...lesson,
    moduleId: module.id,
    moduleTitle: module.title,
    moduleSummary: module.summary,
    globalIndex: 0,
  })),
);

flattenedLessons.forEach((lesson, index) => {
  lesson.globalIndex = index;
});

const totalLessons = flattenedLessons.length;
const firstLesson = flattenedLessons[0];

const triggerCelebration = () => {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  confetti({
    particleCount: 140,
    spread: 96,
    origin: { y: 0.65 },
    ticks: 260,
  });

  setTimeout(() => {
    confetti({
      particleCount: 100,
      angle: 60,
      spread: 72,
      origin: { x: 0 },
    });
    confetti({
      particleCount: 100,
      angle: 120,
      spread: 72,
      origin: { x: 1 },
    });
  }, 220);
};

export function GondwanaLearningExperience() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [activeLessonId, setActiveLessonId] = useState(firstLesson.id);

  const completedLessonSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const completedCount = completedLessonIds.length;
  const activeLesson = flattenedLessons.find((lesson) => lesson.id === activeLessonId) ?? firstLesson;
  const activeIndex = activeLesson.globalIndex;
  const nextLesson = flattenedLessons[activeIndex + 1];
  const hasCompletedActiveLesson = completedLessonSet.has(activeLesson.id);
  const isFinalLesson = activeIndex === totalLessons - 1;
  const progressPercentage = Math.round((completedCount / totalLessons) * 100);

  const handlePointerMove = (event: MouseEvent<HTMLElement>) => {
    const { currentTarget, clientX, clientY } = event;
    const bounds = currentTarget.getBoundingClientRect();
    const pointerX = ((clientX - bounds.left) / bounds.width) * 100;
    const pointerY = ((clientY - bounds.top) / bounds.height) * 100;

    currentTarget.style.setProperty("--pointer-x", `${pointerX}%`);
    currentTarget.style.setProperty("--pointer-y", `${pointerY}%`);
  };

  const isUnlocked = (lessonIndex: number) => lessonIndex <= completedCount;

  const handleLessonSelect = (lessonId: string, lessonIndex: number) => {
    if (!isUnlocked(lessonIndex)) return;
    setActiveLessonId(lessonId);
  };

  const handleSimulateVideoEnd = () => {
    if (hasCompletedActiveLesson) return;

    setCompletedLessonIds((previous) => [...previous, activeLesson.id]);
    toast({
      title: "🎉  Parabéns, nova fase liberada!",
    });

    if (isFinalLesson) {
      triggerCelebration();
    }
  };

  const handleNextVideo = () => {
    if (!hasCompletedActiveLesson || !nextLesson) return;
    setActiveLessonId(nextLesson.id);
  };

  if (!isSignedIn) {
    return (
      <div className="gondwana-app min-h-screen">
        <main className="container flex min-h-screen items-center justify-center py-8">
          <section className="gondwana-shell mx-auto w-full max-w-2xl px-6 py-10 text-center sm:px-10 sm:py-14">
            <div className="mx-auto flex h-16 w-16 animate-float items-center justify-center rounded-[1.5rem] border border-border/70 bg-accent/60 text-foreground shadow-glow">
              <Sparkles className="h-8 w-8" />
            </div>
            <p className="module-chip mt-6">Internal learning platform</p>
            <h1 className="mt-6 font-display text-4xl leading-tight sm:text-5xl">
              Trilha de Aprendizagem Gondwana
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              A modern, gamified journey for internal onboarding, tools mastery, and sales confidence.
            </p>
            <Button className="mt-10 w-full" variant="google" size="xl" onClick={() => setIsSignedIn(true)}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-panel text-sm font-display">
                G
              </span>
              <span>Sign in with Google</span>
            </Button>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="gondwana-app min-h-screen py-6 sm:py-8">
      <main className="container">
        <section className="gondwana-shell p-4 sm:p-6" onMouseMove={handlePointerMove}>
          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
            <aside className="gondwana-card p-4 sm:p-5 lg:sticky lg:top-6 lg:h-[calc(100vh-5rem)] lg:overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="module-chip">Modules</p>
                  <h2 className="mt-4 font-display text-2xl">Your trail map</h2>
                </div>
                <div className="rounded-2xl border border-border/70 bg-accent/60 px-3 py-2 text-right">
                  <div className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Progress</div>
                  <div className="font-display text-lg">{progressPercentage}%</div>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                {modules.map((module) => (
                  <div key={module.id} className="gondwana-card p-3">
                    <div className="px-1 pb-3">
                      <h3 className="font-display text-lg">{module.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{module.summary}</p>
                    </div>
                    <div className="space-y-2">
                      {module.lessons.map((lesson) => {
                        const lessonMeta = flattenedLessons.find((item) => item.id === lesson.id)!;
                        const lessonCompleted = completedLessonSet.has(lesson.id);
                        const lessonLocked = !isUnlocked(lessonMeta.globalIndex);
                        const lessonCurrent = activeLessonId === lesson.id;

                        return (
                          <button
                            key={lesson.id}
                            className="lesson-row"
                            data-state={lessonLocked ? "locked" : lessonCurrent ? "current" : lessonCompleted ? "completed" : "available"}
                            disabled={lessonLocked}
                            onClick={() => handleLessonSelect(lesson.id, lessonMeta.globalIndex)}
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

            <div className="space-y-6">
              <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div>
                  <p className="module-chip">{activeLesson.moduleTitle}</p>
                  <h1 className="mt-4 font-display text-3xl leading-tight text-foreground sm:text-4xl lg:text-5xl">
                    {activeLesson.title}
                  </h1>
                  <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                    {activeLesson.description}
                  </p>
                </div>

                <div className="gondwana-card w-full max-w-sm p-4">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>Journey progress</span>
                    <span>{completedCount}/{totalLessons} lessons</span>
                  </div>
                  <div className="progress-track mt-3">
                    <div className="progress-bar" style={{ width: `${progressPercentage}%` }} />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Finish this lesson to unlock the next phase of the trail.
                  </p>
                </div>
              </header>

              <section className="gondwana-video aspect-video bg-panel p-6 sm:p-8">
                <div className="relative z-10 flex h-full flex-col justify-between rounded-[calc(var(--radius)+0.1rem)] border border-border/60 bg-background/15 p-5">
                  <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                    <div className="module-chip">
                      <BookOpen className="h-3.5 w-3.5" />
                      Lesson player
                    </div>
                    <span>{activeLesson.duration}</span>
                  </div>
                  <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <PlayCircle className="h-16 w-16 text-foreground sm:h-20 sm:w-20" />
                    <p className="mt-4 font-display text-2xl">YouTube Player Placeholder</p>
                    <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
                      Large training video area for the current lesson, ready to be replaced by your embedded player.
                    </p>
                  </div>
                </div>
              </section>

              <section className="gondwana-card p-5 sm:p-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="font-display text-2xl">Supplementary materials</h2>
                    <p className="mt-2 text-muted-foreground">
                      Download the support content for <span className="font-semibold text-foreground">{activeLesson.material}</span>.
                    </p>
                  </div>
                  <Button variant="outline" size="lg">
                    <Download className="h-4 w-4" />
                    Download PDF
                  </Button>
                </div>
              </section>

              <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="gondwana-card p-5 sm:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="font-display text-2xl">Gamification controls</h2>
                      <p className="mt-2 text-muted-foreground">
                        Use this button to simulate the end of the current video and unlock the next lesson.
                      </p>
                    </div>
                    <Button
                      className="md:min-w-56"
                      disabled={hasCompletedActiveLesson}
                      onClick={handleSimulateVideoEnd}
                      size="lg"
                      variant="secondary"
                    >
                      {hasCompletedActiveLesson ? "Lesson completed" : "Simulate video end"}
                    </Button>
                  </div>
                </div>

                {nextLesson ? (
                  <Button
                    className="h-full min-h-20 w-full lg:min-w-64"
                    disabled={!hasCompletedActiveLesson}
                    onClick={handleNextVideo}
                    size="lg"
                    variant="next"
                  >
                    Next Video
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                ) : (
                  <div className="gondwana-card flex min-h-20 items-center gap-3 p-5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border/70 bg-success/15 text-success">
                      <Trophy className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="font-display text-lg">Final mission complete</p>
                      <p className="text-sm text-muted-foreground">The confetti celebration is triggered on the last lesson.</p>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
