import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import type { OnboardingStep } from "../onboarding-data";

type Props = {
  step: OnboardingStep;
  onComplete: () => void;
  isCompleted: boolean;
};

export function StepSlides({ step, onComplete, isCompleted }: Props) {
  const [canContinue, setCanContinue] = useState(isCompleted);

  // For embedded presentations, we allow continuing after a reasonable time (30s)
  // since we can't detect scroll position inside an iframe
  useState(() => {
    if (isCompleted) return;
    const timer = setTimeout(() => setCanContinue(true), 30000);
    return () => clearTimeout(timer);
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <p className="module-chip mx-auto">{step.icon} {step.title}</p>
        <h2 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">
          {step.subtitle}
        </h2>
      </div>

      <div className="gondwana-card mx-auto max-w-4xl overflow-hidden">
        <iframe
          src={step.embedUrl}
          className="h-[70vh] w-full border-0"
          allow="autoplay"
          allowFullScreen
          title={step.title}
        />
      </div>

      <div className="flex flex-col items-center gap-2">
        {!canContinue && (
          <p className="text-sm text-muted-foreground">
            Navegue pela apresentação para liberar o botão de continuar.
          </p>
        )}
        <Button
          disabled={!canContinue}
          onClick={onComplete}
          size="lg"
          type="button"
          variant="next"
        >
          Continuar
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
