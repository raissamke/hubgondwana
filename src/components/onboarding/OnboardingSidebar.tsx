import { CheckCircle2, LockKeyhole } from "lucide-react";

import { ONBOARDING_STEPS } from "./onboarding-data";

type OnboardingSidebarProps = {
  currentStepNumber: number;
  completedSteps: Set<string>;
  progressPercentage: number;
  onStepSelect: (stepNumber: number) => void;
};

/**
 * Sidebar do Ritual de Embarque, no mesmo padrão visual da trilha oficial
 * (GondwanaSidebar): mesmo cartão, mesmo module-chip, mesmas lesson-rows.
 */
export function OnboardingSidebar({
  currentStepNumber,
  completedSteps,
  progressPercentage,
  onStepSelect,
}: OnboardingSidebarProps) {
  return (
    <aside className="gondwana-card p-4 sm:p-5 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="module-chip">Onboarding</p>
          <h2 className="mt-4 font-display text-2xl">Ritual de Embarque</h2>
        </div>
        <div className="rounded-xl border border-border bg-muted/50 px-3 py-2 text-right">
          <div className="boarding-label">Progresso</div>
          <div className="font-display text-lg text-foreground">{progressPercentage}%</div>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        {ONBOARDING_STEPS.map((step) => {
          const isDone = completedSteps.has(step.id);
          const isCurrent = step.number === currentStepNumber;
          const canNavigate = isDone || isCurrent;

          return (
            <button
              key={step.id}
              type="button"
              className="lesson-row"
              data-state={isCurrent ? "current" : isDone ? "completed" : canNavigate ? "available" : "locked"}
              disabled={!canNavigate}
              onClick={() => canNavigate && onStepSelect(step.number)}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${
                  isDone
                    ? "bg-success/15 text-success"
                    : canNavigate
                      ? "bg-primary/10 text-primary"
                      : "bg-muted/40 text-muted-foreground"
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : canNavigate ? (
                  <span className="text-base">{step.icon}</span>
                ) : (
                  <LockKeyhole className="h-5 w-5" />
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
    </aside>
  );
}
