import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { EditorialViewer } from "@/components/editorial/EditorialViewer";
import type { OnboardingStep } from "../onboarding-data";

type Props = {
  step: OnboardingStep;
  onComplete: () => void;
  isCompleted: boolean;
};

export function StepSlides({ step, onComplete, isCompleted }: Props) {
  const [canContinue, setCanContinue] = useState(isCompleted);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <p className="module-chip mx-auto">
          {step.icon} {step.title}
        </p>
        <h2 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">
          {step.subtitle}
        </h2>
      </div>

      {step.embedUrl && (
        <EditorialViewer
          embedUrl={step.embedUrl}
          totalPages={step.totalPages ?? 15}
          title={step.title}
          onAllPagesViewed={() => setCanContinue(true)}
        />
      )}

      <div className="flex flex-col items-center gap-2">
        {!canContinue && (
          <p className="text-sm text-muted-foreground">
            Navegue por todas as páginas para liberar o botão de continuar.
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
