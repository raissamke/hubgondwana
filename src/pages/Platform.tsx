import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { GondwanaLearningExperience } from "@/components/gondwana/GondwanaLearningExperience";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";

const Platform = () => {
  const { isOnboardingComplete } = useAuth();
  const navigate = useNavigate();

  if (!isOnboardingComplete) {
    return (
      <div className="min-h-screen bg-background">
        <HubNavbar />
        <main className="container max-w-2xl py-20 text-center">
          <span className="text-5xl">🧭</span>
          <h1 className="mt-6 font-display text-3xl text-foreground sm:text-4xl">
            Complete o Ritual de Embarque primeiro
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Antes de acessar a Trilha do Conhecimento, finalize todos os passos do onboarding.
          </p>
          <Button
            className="mt-8"
            onClick={() => navigate("/onboarding")}
            size="xl"
            type="button"
            variant="hero"
          >
            Ir para o Embarque
            <ChevronRight className="h-5 w-5" />
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <GondwanaLearningExperience />
    </div>
  );
};

export default Platform;
