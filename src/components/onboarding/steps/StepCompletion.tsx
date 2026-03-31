import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { OnboardingStep } from "../onboarding-data";

type Props = {
  step: OnboardingStep;
  onComplete: () => void;
  isCompleted: boolean;
};

export function StepCompletion({ step, onComplete, isCompleted }: Props) {
  const navigate = useNavigate();
  const [showFinal, setShowFinal] = useState(isCompleted);
  const [canContinue, setCanContinue] = useState(isCompleted);

  // Timer to enable continue after viewing slides
  useEffect(() => {
    if (isCompleted) return;
    const timer = setTimeout(() => setCanContinue(true), 30000);
    return () => clearTimeout(timer);
  }, [isCompleted]);

  const handleFinish = () => {
    onComplete();
    setShowFinal(true);

    // Confetti celebration
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.65 } });
      setTimeout(() => {
        confetti({ particleCount: 80, angle: 60, spread: 70, origin: { x: 0 } });
        confetti({ particleCount: 80, angle: 120, spread: 70, origin: { x: 1 } });
      }, 200);
    }
  };

  if (showFinal) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center animate-fade-in">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-primary bg-primary/10">
          <span className="text-5xl">🌎</span>
        </div>
        <h1 className="mt-8 font-display text-4xl leading-tight text-foreground sm:text-5xl">
          Tripulação Ativada
        </h1>
        <p className="mt-4 max-w-md text-lg text-muted-foreground leading-relaxed">
          Agora você oficialmente embarcou.
          <br />
          Bem-vindo à jornada Gondwana.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
          ✓ Embarque concluído
        </div>
        <Button
          className="mt-10"
          onClick={() => navigate("/platform")}
          size="xl"
          type="button"
          variant="hero"
        >
          Ir para Trilha Oficial
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <p className="module-chip mx-auto">{step.icon} {step.title}</p>
        <h2 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">
          {step.subtitle}
        </h2>
      </div>

      {step.embedUrl && (
        <div className="gondwana-card mx-auto max-w-4xl overflow-hidden">
          <iframe
            src={step.embedUrl}
            className="h-[70vh] w-full border-0"
            allow="autoplay"
            allowFullScreen
            title={step.title}
          />
        </div>
      )}

      <div className="flex flex-col items-center gap-2">
        {!canContinue && (
          <p className="text-sm text-muted-foreground">
            Navegue pela apresentação para finalizar...
          </p>
        )}
        <Button
          disabled={!canContinue}
          onClick={handleFinish}
          size="xl"
          type="button"
          variant="hero"
        >
          Finalizar Embarque 🎉
        </Button>
      </div>
    </div>
  );
}
