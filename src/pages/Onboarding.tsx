import { useCallback, useMemo, useState, type MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { OnboardingSidebar } from "@/components/onboarding/OnboardingSidebar";
import { ONBOARDING_STEPS, TOTAL_ONBOARDING_STEPS } from "@/components/onboarding/onboarding-data";

import { StepWelcome } from "@/components/onboarding/steps/StepWelcome";
import { StepVideo } from "@/components/onboarding/steps/StepVideo";
import { StepSlides } from "@/components/onboarding/steps/StepSlides";
import { StepDocumentsInfo } from "@/components/onboarding/steps/StepDocumentsInfo";
import { StepLibrary } from "@/components/onboarding/steps/StepLibrary";
import { StepCompletion } from "@/components/onboarding/steps/StepCompletion";
import { toast } from "@/hooks/use-toast";

export default function Onboarding() {
  const { user, onboardingProgress } = useAuth();
  const location = useLocation();
  const completedSteps = useMemo(() => new Set(onboardingProgress), [onboardingProgress]);

  // Start at the first incomplete step, or step 1 if all done (free access)
  const firstIncompleteIndex = ONBOARDING_STEPS.findIndex(
    (s) => !completedSteps.has(s.id)
  );
  const defaultStepNumber = firstIncompleteIndex === -1 ? 1 : firstIncompleteIndex + 1;

  // Permite chegar direto num passo específico (ex.: clicado na barra lateral
  // da Trilha), desde que já esteja concluído ou seja o próximo disponível —
  // mesma regra usada para habilitar a navegação na barra de progresso.
  const requestedStepNumber = (location.state as { stepNumber?: number } | null)?.stepNumber;
  const isStepReachable = (stepNumber: number) => {
    const step = ONBOARDING_STEPS[stepNumber - 1];
    return !!step && (completedSteps.has(step.id) || stepNumber === defaultStepNumber);
  };
  const initialStepNumber =
    requestedStepNumber && isStepReachable(requestedStepNumber)
      ? requestedStepNumber
      : defaultStepNumber;

  const [currentStepNumber, setCurrentStepNumber] = useState(initialStepNumber);

  const currentStep = ONBOARDING_STEPS[currentStepNumber - 1];

  const handleStepComplete = useCallback(async () => {
    if (!user || !currentStep) return;

    const alreadyCompleted = completedSteps.has(currentStep.id);

    try {
      if (!alreadyCompleted) {
        await updateDoc(doc(firebaseDb, "users", user.uid), {
          onboardingProgress: arrayUnion(currentStep.id),
        });
      }

      // Advance to next step if available
      if (currentStepNumber < TOTAL_ONBOARDING_STEPS) {
        setCurrentStepNumber((prev) => prev + 1);
      }
    } catch {
      toast({
        title: "Não foi possível salvar seu progresso",
        description: "Tente novamente.",
      });
    }
  }, [user, currentStep, currentStepNumber, completedSteps]);

  // Allow navigating to any completed step or the next available one
  const handleStepSelect = useCallback((stepNumber: number) => {
    setCurrentStepNumber(stepNumber);
  }, []);

  const handlePointerMove = (event: MouseEvent<HTMLElement>) => {
    const { currentTarget, clientX, clientY } = event;
    const bounds = currentTarget.getBoundingClientRect();
    const pointerX = ((clientX - bounds.left) / bounds.width) * 100;
    const pointerY = ((clientY - bounds.top) / bounds.height) * 100;

    currentTarget.style.setProperty("--pointer-x", `${pointerX}%`);
    currentTarget.style.setProperty("--pointer-y", `${pointerY}%`);
  };

  if (!currentStep) return null;

  const isCompleted = completedSteps.has(currentStep.id);
  const progressPercentage = Math.round((completedSteps.size / TOTAL_ONBOARDING_STEPS) * 100);

  const renderStep = () => {
    switch (currentStep.type) {
      case "welcome":
        return <StepWelcome onComplete={handleStepComplete} />;
      case "video":
        return (
          <StepVideo
            step={currentStep}
            onComplete={handleStepComplete}
            isCompleted={isCompleted}
          />
        );
      case "slides":
        return (
          <StepSlides
            step={currentStep}
            onComplete={handleStepComplete}
            isCompleted={isCompleted}
          />
        );
      case "documents-info":
        return (
          <StepDocumentsInfo
            step={currentStep}
            onComplete={handleStepComplete}
          />
        );
      case "library":
        return (
          <StepLibrary
            step={currentStep}
            onComplete={handleStepComplete}
            isCompleted={isCompleted}
          />
        );
      case "completion":
        return (
          <StepCompletion
            step={currentStep}
            onComplete={handleStepComplete}
            isCompleted={isCompleted}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <div className="gondwana-app py-6 sm:py-8">
        <main className="container">
          <section className="gondwana-shell p-4 sm:p-6" onMouseMove={handlePointerMove}>
            <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
              <OnboardingSidebar
                currentStepNumber={currentStepNumber}
                completedSteps={completedSteps}
                progressPercentage={progressPercentage}
                onStepSelect={handleStepSelect}
              />

              <div className="space-y-6">{renderStep()}</div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
