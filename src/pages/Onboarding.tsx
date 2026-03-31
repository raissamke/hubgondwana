import { useCallback, useEffect, useMemo, useState } from "react";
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

  // Find the first incomplete step
  const firstIncompleteIndex = ONBOARDING_STEPS.findIndex(
    (s) => !completedSteps.has(s.id)
  );
  const initialStep = firstIncompleteIndex === -1
    ? TOTAL_ONBOARDING_STEPS
    : firstIncompleteIndex + 1;

  const [currentStepNumber, setCurrentStepNumber] = useState(initialStep);

  // Sync when onboardingProgress changes (e.g., on mount)
  useEffect(() => {
    const idx = ONBOARDING_STEPS.findIndex((s) => !completedSteps.has(s.id));
    const target = idx === -1 ? TOTAL_ONBOARDING_STEPS : idx + 1;
    if (target > currentStepNumber) {
      setCurrentStepNumber(target);
    }
  }, [completedSteps, currentStepNumber]);

  const currentStep = ONBOARDING_STEPS[currentStepNumber - 1];

  const handleStepComplete = useCallback(async () => {
    if (!user || !currentStep) return;

    try {
      await updateDoc(doc(firebaseDb, "users", user.uid), {
        onboardingProgress: arrayUnion(currentStep.id),
      });

      if (currentStepNumber < TOTAL_ONBOARDING_STEPS) {
        setCurrentStepNumber((prev) => prev + 1);
      }
    } catch {
      toast({
        title: "Não foi possível salvar seu progresso",
        description: "Tente novamente.",
      });
    }
  }, [user, currentStep, currentStepNumber]);

  if (!currentStep) {
    // All steps completed — show the final screen
    const lastStep = ONBOARDING_STEPS[TOTAL_ONBOARDING_STEPS - 1];
    return (
      <div className="min-h-screen bg-background">
        <HubNavbar />
        <OnboardingProgressBar currentStep={TOTAL_ONBOARDING_STEPS} completedSteps={completedSteps} />
        <main className="container max-w-5xl py-10">
          <StepCompletion step={lastStep} onComplete={() => {}} isCompleted />
        </main>
      </div>
    );
  }

  const renderStep = () => {
    const isCompleted = completedSteps.has(currentStep.id);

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
      <OnboardingProgressBar currentStep={currentStepNumber} completedSteps={completedSteps} />
      <main className="container max-w-5xl py-10">
        {renderStep()}
      </main>
    </div>
  );
}
