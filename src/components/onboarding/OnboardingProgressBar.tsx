import { ONBOARDING_STEPS } from "./onboarding-data";

type Props = {
  currentStep: number;
  completedSteps: Set<string>;
  onStepSelect?: (stepNumber: number) => void;
};

export function OnboardingProgressBar({ currentStep, completedSteps, onStepSelect }: Props) {
  const percentage = Math.round((completedSteps.size / ONBOARDING_STEPS.length) * 100);

  return (
    <div className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="container max-w-5xl py-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-display text-base text-foreground">
            Ritual de Embarque
          </span>
          <span className="text-muted-foreground">
            Passo {currentStep} de {ONBOARDING_STEPS.length} · {percentage}%
          </span>
        </div>
        <div className="progress-track mt-2">
          <div
            className="progress-bar"
            style={{ width: `${percentage}%` }}
          />
        </div>
        {/* Step indicators — clickable for completed steps */}
        <div className="mt-2 flex gap-1">
          {ONBOARDING_STEPS.map((step) => {
            const isDone = completedSteps.has(step.id);
            const isCurrent = step.number === currentStep;
            const canNavigate = onStepSelect && (isDone || isCurrent);

            return (
              <button
                key={step.id}
                type="button"
                disabled={!canNavigate}
                onClick={() => canNavigate && onStepSelect(step.number)}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  isDone
                    ? "bg-primary cursor-pointer hover:bg-primary/80"
                    : isCurrent
                      ? "bg-primary/40"
                      : "bg-muted"
                }`}
                title={`${step.title} — Passo ${step.number}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
