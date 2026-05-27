import { useEffect, useMemo, useState } from "react";

import {
  ONBOARDING_STEPS as DEFAULT_STEPS,
  type OnboardingStep,
} from "@/components/onboarding/onboarding-data";
import { COLLECTIONS, subscribeOrdered } from "@/lib/content-store";

export type OnboardingStepDoc = OnboardingStep & { order: number };

export function useOnboardingSteps() {
  const [data, setData] = useState<OnboardingStepDoc[] | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeOrdered<OnboardingStepDoc>(
      COLLECTIONS.onboarding,
      setData,
    );
    return unsubscribe;
  }, []);

  return useMemo(() => {
    const isLoading = data === null;
    const steps: OnboardingStep[] =
      !data || data.length === 0
        ? DEFAULT_STEPS
        : data.map((step, index) => ({ ...step, number: index + 1 }));
    return { steps, total: steps.length, isLoading };
  }, [data]);
}
