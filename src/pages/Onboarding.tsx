import { useCallback, useMemo, useState } from "react";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { OnboardingProgressBar } from "@/components/onboarding/OnboardingProgressBar";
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
  const completedSteps = useMemo(() => new Set(onboardingProgress), [onboardingProgress]);

  // Start at the first incomplete step, or step 1 if all done (free access)
  const firstIncompleteIndex = ONBOARDING_STEPS.findIndex(
    (s) => !completedSteps.has(s.id)
  );
  const [currentStepNumber, setCurrentStepNumber] = useState(
    firstIncompleteIndex === -1 ? 1 : firstIncompleteIndex + 1
  );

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

  if (!currentStep) return null;

  const isCompleted = completedSteps.has(currentStep.id);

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
      <OnboardingProgressBar
        currentStep={currentStepNumber}
        completedSteps={completedSteps}
        onStepSelect={handleStepSelect}
      />
      <main className="container max-w-5xl py-10">
        {renderStep()}
      </main>
    </div>
  );
}
