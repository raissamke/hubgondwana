import { useCallback, useMemo, useState } from "react";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { OnboardingProgressBar } from "@/components/onboarding/OnboardingProgressBar";
import { useOnboardingSteps } from "@/hooks/useOnboardingSteps";

import { StepWelcome } from "@/components/onboarding/steps/StepWelcome";
import { StepVideo } from "@/components/onboarding/steps/StepVideo";
import { StepSlides } from "@/components/onboarding/steps/StepSlides";
import { StepDocumentsInfo } from "@/components/onboarding/steps/StepDocumentsInfo";
import { StepLibrary } from "@/components/onboarding/steps/StepLibrary";
import { StepCompletion } from "@/components/onboarding/steps/StepCompletion";
import { toast } from "@/hooks/use-toast";

export default function Onboarding() {
  const { user, onboardingProgress } = useAuth();
  const { steps, total, isLoading } = useOnboardingSteps();
  const completedSteps = useMemo(() => new Set(onboardingProgress), [onboardingProgress]);

  const firstIncompleteIndex = steps.findIndex(
    (s) => !completedSteps.has(s.id)
  );
  const [currentStepNumber, setCurrentStepNumber] = useState(
    firstIncompleteIndex === -1 ? 1 : firstIncompleteIndex + 1
  );

  const currentStep = steps[currentStepNumber - 1];

  const handleStepComplete = useCallback(async () => {
    if (!user || !currentStep) return;

    const alreadyCompleted = completedSteps.has(currentStep.id);

    try {
      if (!alreadyCompleted) {
        await updateDoc(doc(firebaseDb, "users", user.uid), {
          onboardingProgress: arrayUnion(currentStep.id),
        });
      }

      if (currentStepNumber < total) {
        setCurrentStepNumber((prev) => prev + 1);
      }
    } catch {
      toast({
        title: "Não foi possível salvar seu progresso",
        description: "Tente novamente.",
      });
    }
  }, [user, currentStep, currentStepNumber, completedSteps, total]);

  const handleStepSelect = useCallback((stepNumber: number) => {
    setCurrentStepNumber(stepNumber);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <HubNavbar />
        <main className="container py-10 text-center text-muted-foreground">
          Carregando onboarding…
        </main>
      </div>
    );
  }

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
        steps={steps}
      />
      <main className="container max-w-5xl py-10">
        {renderStep()}
      </main>
    </div>
  );
}
