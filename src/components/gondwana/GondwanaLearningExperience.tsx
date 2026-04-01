import { useMemo, useState, type MouseEvent } from "react";
import confetti from "canvas-confetti";
import { CheckCircle2, ChevronRight, Download, FileText, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

import { GondwanaSidebar } from "./GondwanaSidebar";
import { GondwanaVideoPlayer } from "./GondwanaVideoPlayer";
import { GondwanaEditorialPlayer } from "./GondwanaEditorialPlayer";
import {
  firstLesson,
  flattenedLessons,
  modules,
  totalLessons,
} from "./gondwana-data";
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
  const { completeLesson, completedLessons } = useAuth();
  const [activeLessonId, setActiveLessonId] = useState(firstLesson.id);
  const [isCompletingLesson, setIsCompletingLesson] = useState(false);

  const completedLessonSet = useMemo(() => new Set(completedLessons), [completedLessons]);
  const lessonsById = useMemo(
    () => new Map(flattenedLessons.map((lesson) => [lesson.id, lesson])),
    [],
  );
  const completedCount = getCompletedTrailCount(completedLessons);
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

  const isUnlocked = (lessonIndex: number) =>
    isLessonUnlocked(lessonIndex, completedCount);

  const handleLessonSelect = (lessonId: string, lessonIndex: number) => {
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

  const contentType = activeLesson.contentType ?? "video";

  const progressLabel =
    contentType === "slides" || contentType === "library"
      ? "Navegue por todas as páginas para salvar a aula e desbloquear o próximo passo."
      : contentType === "info"
        ? "Conclua esta etapa para avançar na trilha."
        : "Assista ao vídeo completo para desbloquear a próxima fase da trilha.";

  const statusLabel = isCompletingLesson
    ? "Salvando progresso..."
    : hasCompletedActiveLesson
      ? "Aula atual concluída"
      : contentType === "slides" || contentType === "library"
        ? "Navegue por todas as páginas"
        : contentType === "info"
          ? "Clique em concluir para avançar"
          : "Assista até o último segundo";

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
                    {progressLabel}
                  </p>
                </div>
              </header>

              {/* ── Content area ── */}
              {contentType === "info" ? (
                <section className="gondwana-card flex flex-col items-center justify-center p-8 sm:p-12 text-center">
                  <span className="flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-primary/10 text-primary">
                    {hasCompletedActiveLesson ? (
                      <CheckCircle2 className="h-10 w-10" />
                    ) : (
                      <FileText className="h-10 w-10" />
                    )}
                  </span>
                  <h2 className="mt-6 font-display text-2xl text-foreground">
                    {activeLesson.title}
                  </h2>
                  <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
                    {activeLesson.description}
                  </p>
                  {!hasCompletedActiveLesson && (
                    <Button
                      className="mt-8"
                      disabled={isCompletingLesson}
                      onClick={handleLessonComplete}
                      size="lg"
                      type="button"
                    >
                      {isCompletingLesson ? "Salvando..." : "Concluir esta etapa"}
                    </Button>
                  )}
                </section>
              ) : contentType === "slides" || contentType === "library" ? (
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

              {/* ── Materials section (hide for info type with no material) ── */}
              {activeLesson.material && (
                <section className="gondwana-card p-5 sm:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="font-display text-2xl">Materiais complementares</h2>
                      <p className="mt-2 text-muted-foreground">
                        Baixe o conteúdo de apoio para <span className="font-semibold text-foreground">{activeLesson.material}</span>.
                      </p>
                    </div>
                    <Button size="lg" type="button" variant="outline">
                      <Download className="h-4 w-4" />
                      Baixar PDF
                    </Button>
                  </div>
                </section>
              )}

              <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="gondwana-card p-5 sm:p-6">
                  <h2 className="font-display text-2xl">Regras de progressão</h2>
                  <p className="mt-2 text-muted-foreground">
                    {progressLabel}
                  </p>
                  <div className="mt-4 module-chip">
                    {statusLabel}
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
                    Próximo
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
