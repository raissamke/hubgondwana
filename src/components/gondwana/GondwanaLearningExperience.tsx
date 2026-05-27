import { useMemo, useState, type MouseEvent } from "react";
import confetti from "canvas-confetti";
import { ChevronRight, Download, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

import { GondwanaSidebar } from "./GondwanaSidebar";
import { GondwanaVideoPlayer } from "./GondwanaVideoPlayer";
import { GondwanaEditorialPlayer } from "./GondwanaEditorialPlayer";
import { useContentModules } from "@/hooks/useContentModules";
import {
  getCompletedTrailCount,
  isLessonUnlocked,
} from "./gondwana-progress";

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
  const { completeLesson, completedLessons, onboardingProgress, isOnboardingComplete } = useAuth();
  const { modules, flattenedLessons, totalLessons } = useContentModules();
  const firstLesson = flattenedLessons[0];
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [isCompletingLesson, setIsCompletingLesson] = useState(false);

  const completedLessonSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const onboardingSet = useMemo(() => new Set(onboardingProgress), [onboardingProgress]);
  const lessonsById = useMemo(
    () => new Map(flattenedLessons.map((lesson) => [lesson.id, lesson] as const)),
    [flattenedLessons],
  );
  const completedCount = getCompletedTrailCount(completedLessons, flattenedLessons);
  const activeLesson =
    (activeLessonId ? lessonsById.get(activeLessonId) : undefined) ?? firstLesson;

  if (!activeLesson) {
    return (
      <div className="container py-12 text-center text-muted-foreground">
        Nenhuma trilha disponível ainda. Peça ao administrador para criar módulos.
      </div>
    );
  }

  const activeIndex = activeLesson.globalIndex;
  const nextLesson = flattenedLessons[activeIndex + 1];
  const hasCompletedActiveLesson = completedLessonSet.has(activeLesson.id);
  const isFinalLesson = activeIndex === totalLessons - 1;
  const progressPercentage = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const handlePointerMove = (event: MouseEvent<HTMLElement>) => {
    const { currentTarget, clientX, clientY } = event;
    const bounds = currentTarget.getBoundingClientRect();
    const pointerX = ((clientX - bounds.left) / bounds.width) * 100;
    const pointerY = ((clientY - bounds.top) / bounds.height) * 100;

    currentTarget.style.setProperty("--pointer-x", `${pointerX}%`);
    currentTarget.style.setProperty("--pointer-y", `${pointerY}%`);
  };

  const isUnlocked = (lessonIndex: number) => {
    const lesson = flattenedLessons[lessonIndex];
    if (!lesson) return false;
    const previous = flattenedLessons[lessonIndex - 1];
    // First lesson of each module is always unlocked
    if (!previous || previous.moduleId !== lesson.moduleId) return true;
    // Otherwise requires the previous lesson of the same module to be completed
    return completedLessonSet.has(previous.id);
  };

  const handleLessonSelect = (lessonId: string, lessonIndex: number) => {
    if (!isOnboardingComplete) return;
    if (!isUnlocked(lessonIndex)) return;
    setActiveLessonId(lessonId);
  };

  const handleLessonComplete = async () => {
    if (hasCompletedActiveLesson || isCompletingLesson) return;

    setIsCompletingLesson(true);

    try {
      await completeLesson(activeLesson.id);
      toast({
        title: "🎉 Parabéns, você concluiu essa fase!",
      });

      if (isFinalLesson) {
        triggerCelebration();
      }
    } catch {
      toast({
        title: "Não foi possível salvar seu progresso",
        description: "Tente novamente.",
      });
    } finally {
      setIsCompletingLesson(false);
    }
  };

  const handleNextVideo = () => {
    if (!hasCompletedActiveLesson || !nextLesson) return;
    setActiveLessonId(nextLesson.id);
  };

  return (
    <div className="gondwana-app py-6 sm:py-8">
      <main className="container">
        <section className="gondwana-shell p-4 sm:p-6" onMouseMove={handlePointerMove}>
          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
            <GondwanaSidebar
              activeLessonId={activeLessonId}
              completedLessonSet={completedLessonSet}
              isUnlocked={isUnlocked}
              lessonsById={lessonsById}
              modules={modules}
              onLessonSelect={handleLessonSelect}
              progressPercentage={progressPercentage}
              onboardingProgress={onboardingSet}
              isOnboardingComplete={isOnboardingComplete}
            />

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
                    <span>Progresso da jornada</span>
                    <span>{completedCount}/{totalLessons} aulas</span>
                  </div>
                  <div className="progress-track mt-3">
                    <div className="progress-bar" style={{ width: `${progressPercentage}%` }} />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Assista ao vídeo completo para desbloquear a próxima fase da trilha.
                  </p>
                </div>
              </header>

              {(activeLesson.contentType === "slides" || activeLesson.contentType === "library") ? (
                <GondwanaEditorialPlayer
                  activeLesson={activeLesson}
                  hasCompletedActiveLesson={hasCompletedActiveLesson}
                  isCompletingLesson={isCompletingLesson}
                  onAllViewed={handleLessonComplete}
                />
              ) : (
                <GondwanaVideoPlayer
                  activeLesson={activeLesson}
                  hasCompletedActiveLesson={hasCompletedActiveLesson}
                  isCompletingLesson={isCompletingLesson}
                  onLessonEnd={handleLessonComplete}
                />
              )}

              {(activeLesson.material || activeLesson.materialUrl) && (
                <section className="gondwana-card p-5 sm:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="font-display text-2xl">Materiais complementares</h2>
                      <p className="mt-2 text-muted-foreground">
                        Baixe o conteúdo de apoio
                        {activeLesson.material ? (
                          <>
                            {" "}para <span className="font-semibold text-foreground">{activeLesson.material}</span>
                          </>
                        ) : null}
                        .
                      </p>
                    </div>
                    {activeLesson.materialUrl ? (
                      <Button size="lg" type="button" variant="outline" asChild>
                        <a href={activeLesson.materialUrl} target="_blank" rel="noopener noreferrer">
                          <Download className="h-4 w-4" />
                          Abrir material
                        </a>
                      </Button>
                    ) : (
                      <Button size="lg" type="button" variant="outline" disabled>
                        <Download className="h-4 w-4" />
                        Sem link disponível
                      </Button>
                    )}
                  </div>
                </section>
              )}


              <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="gondwana-card p-5 sm:p-6">
                  <h2 className="font-display text-2xl">Regras de progressão</h2>
                  <p className="mt-2 text-muted-foreground">
                    {activeLesson.contentType === "slides" || activeLesson.contentType === "library"
                      ? "Navegue por todas as páginas para salvar a aula e desbloquear o próximo passo."
                      : "Somente o término do vídeo salva a aula atual e desbloqueia o próximo passo."}
                  </p>
                  <div className="mt-4 module-chip">
                    {isCompletingLesson
                      ? "Salvando progresso..."
                      : hasCompletedActiveLesson
                        ? "Aula atual concluída"
                        : activeLesson.contentType === "slides" || activeLesson.contentType === "library"
                          ? "Navegue por todas as páginas"
                          : "Assista até o último segundo"}
                  </div>
                </div>

                {nextLesson ? (
                  <Button
                    className="h-full min-h-20 w-full lg:min-w-64"
                    disabled={!hasCompletedActiveLesson}
                    onClick={handleNextVideo}
                    size="lg"
                    type="button"
                    variant="next"
                  >
                    Próximo Vídeo
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                ) : (
                  <div className="gondwana-card flex min-h-20 items-center gap-3 p-5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-success/15 text-success">
                      <Trophy className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="font-display text-lg">Missão final concluída</p>
                      <p className="text-sm text-muted-foreground">A celebração com confetes é ativada na última aula.</p>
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
