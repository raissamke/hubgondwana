import { useState } from "react";
import YouTube from "react-youtube";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import type { OnboardingStep } from "../onboarding-data";

type Props = {
  step: OnboardingStep;
  onComplete: () => void;
  isCompleted: boolean;
};

export function StepVideo({ step, onComplete, isCompleted }: Props) {
  const [watchedEnough, setWatchedEnough] = useState(isCompleted);

  const handleStateChange = (event: { target: any }) => {
    const player = event.target;
    const duration = player.getDuration();
    const currentTime = player.getCurrentTime();
    if (duration > 0 && currentTime / duration >= 0.9) {
      setWatchedEnough(true);
    }
  };

  const handleEnd = () => {
    setWatchedEnough(true);
  };

  // Poll progress every 2s
  const handleReady = (event: { target: any }) => {
    const player = event.target;
    const interval = setInterval(() => {
      try {
        const duration = player.getDuration();
        const currentTime = player.getCurrentTime();
        if (duration > 0 && currentTime / duration >= 0.9) {
          setWatchedEnough(true);
          clearInterval(interval);
        }
      } catch {
        clearInterval(interval);
      }
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center">
        <p className="module-chip mx-auto">{step.icon} {step.title}</p>
        <h2 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">
          {step.subtitle}
        </h2>
      </div>

      <div className="gondwana-video mx-auto max-w-4xl aspect-video p-3 sm:p-4">
        <YouTube
          className="h-full w-full"
          iframeClassName="h-full w-full rounded-lg"
          videoId={step.videoId}
          onEnd={handleEnd}
          onStateChange={handleStateChange}
          onReady={handleReady}
          opts={{
            width: "100%",
            height: "100%",
            playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
          }}
        />
      </div>

      <div className="flex justify-center">
        <Button
          disabled={!watchedEnough}
          onClick={onComplete}
          size="lg"
          type="button"
          variant="next"
        >
          {watchedEnough ? "Continuar" : "Assista até 90% para continuar"}
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
