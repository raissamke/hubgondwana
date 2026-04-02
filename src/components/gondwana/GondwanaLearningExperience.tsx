import { useMemo, useState, type MouseEvent } from "react";
import confetti from "canvas-confetti";
import { ChevronRight, Download, FileText, ExternalLink, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";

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
  const { completeLesson, completedLessons, isOnboardingComplete } = useAuth();
  const navigate = useNavigate();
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

  const contentType = activeLesson.contentType ?? "video";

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

      if (isFinalLesson || contentType === "completion") {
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

  // Determine progress rule text
  const getProgressRuleText = () => {
    switch (contentType) {
      case "welcome":
        return "Clique em 'Começar jornada' para desbloquear o próximo passo.";
      case "documents-info":
        return "Clique em 'Continuar' para confirmar e avançar.";
      case "completion":
      case "slides":
      case "library":
        return "Navegue por todas as páginas para salvar a aula e desbloquear o próximo passo.";
      default:
        return "Somente o término do vídeo salva a aula atual e desbloqueia o próximo passo.";
    }
  };

  const getProgressChipText = () => {
    if (isCompletingLesson) return "Salvando progresso...";
    if (hasCompletedActiveLesson) return "Aula atual concluída";
    switch (contentType) {
      case "welcome":
        return "Clique para começar";
      case "documents-info":
        return "Confirme para continuar";
      case "completion":
      case "slides":
      case "library":
        return "Navegue por todas as páginas";
      default:
        return "Assista até o último segundo";
    }
  };

  const renderContent = () => {
    switch (contentType) {
      case "welcome":
        return <WelcomeContent onComplete={handleLessonComplete} isCompleted={hasCompletedActiveLesson} />;
      case "documents-info":
        return <DocumentsInfoContent onComplete={handleLessonComplete} isCompleted={hasCompletedActiveLesson} />;
      case "completion":
      case "slides":
      case "library":
        return (
          <GondwanaEditorialPlayer
            activeLesson={activeLesson}
            hasCompletedActiveLesson={hasCompletedActiveLesson}
            isCompletingLesson={isCompletingLesson}
            onAllViewed={handleLessonComplete}
          />
        );
      default:
        return (
          <GondwanaVideoPlayer
            activeLesson={activeLesson}
            hasCompletedActiveLesson={hasCompletedActiveLesson}
            isCompletingLesson={isCompletingLesson}
            onLessonEnd={handleLessonComplete}
          />
        );
    }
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
                    {getProgressRuleText()}
                  </p>
                </div>
              </header>

              {renderContent()}

              {/* Only show materials section for lessons that have material */}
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
                    {getProgressRuleText()}
                  </p>
                  <div className="mt-4 module-chip">
                    {getProgressChipText()}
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

/* ── Inline content components for welcome and documents-info ── */

function WelcomeContent({ onComplete, isCompleted }: { onComplete: () => void; isCompleted: boolean }) {
  const { profile } = useAuth();
  const firstName = profile?.name?.split(" ")[0] ?? "Explorador";

  return (
    <section className="gondwana-card p-8 sm:p-12">
      <div className="flex flex-col items-center justify-center text-center">
        <span className="text-6xl">✨</span>
        <h2 className="mt-8 font-display text-3xl leading-tight text-foreground sm:text-4xl lg:text-5xl">
          Que alegria ter você
          <br />
          na Gondwana, <span className="text-primary">{firstName}</span>.
        </h2>
        <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
          Respire. Essa jornada começa agora.
          <br />
          Você já faz parte.
        </p>
        <p className="mt-3 text-sm text-muted-foreground/70">
          Estamos felizes que você chegou. Prepare-se para conhecer a Gondwana por dentro — nossa cultura, nosso propósito e nosso jeito de caminhar juntos.
        </p>
        {!isCompleted && (
          <Button
            className="mt-10"
            onClick={onComplete}
            size="xl"
            type="button"
            variant="hero"
          >
            Começar jornada!
          </Button>
        )}
      </div>
    </section>
  );
}

function DocumentsInfoContent({ onComplete, isCompleted }: { onComplete: () => void; isCompleted: boolean }) {
  const navigate = useNavigate();

  return (
    <section className="gondwana-card p-8 sm:p-12">
      <div className="flex flex-col items-center text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-primary/10">
          <FileText className="h-10 w-10 text-primary" />
        </div>
        <h3 className="mt-6 font-display text-2xl">Documentos obrigatórios</h3>
        <p className="mt-4 text-muted-foreground leading-relaxed">
          Existem documentos importantes que precisam da sua ciência formal.
          <br />
          Eles estão disponíveis na aba <strong className="text-foreground">Documentos</strong> do Hub.
        </p>
        <p className="mt-2 text-sm text-muted-foreground/70">
          É necessário ler e aceitar formalmente cada documento na aba correspondente.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Button
            onClick={() => navigate("/documentos")}
            size="lg"
            type="button"
            variant="outline"
          >
            <ExternalLink className="h-4 w-4" />
            Ir para Documentos
          </Button>
          {!isCompleted && (
            <Button
              onClick={onComplete}
              size="lg"
              type="button"
              variant="next"
            >
              Continuar
              <ChevronRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
