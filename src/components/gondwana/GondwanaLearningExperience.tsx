import { useMemo, useState, type MouseEvent } from "react";
import confetti from "canvas-confetti";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  LockKeyhole,
  LogOut,
  PlayCircle,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

import {
  firstLesson,
  flattenedLessons,
  modules,
  totalLessons,
} from "./gondwana-data";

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
  const { profile, signOutUser } = useAuth();
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [activeLessonId, setActiveLessonId] = useState(firstLesson.id);

  const completedLessonSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);
  const lessonsById = useMemo(
    () => new Map(flattenedLessons.map((lesson) => [lesson.id, lesson])),
    [],
  );
  const completedCount = completedLessonIds.length;
  const activeLesson = lessonsById.get(activeLessonId) ?? firstLesson;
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

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch {
      toast({
        title: "Sign out failed",
        description: "Please try again.",
      });
    }
  };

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

              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/25 px-3 py-3">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Signed in</p>
                  <p className="truncate text-sm font-medium text-foreground">
                    {profile?.name ?? profile?.email ?? "Google user"}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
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
