import { Button } from "@/components/ui/button";
import { ChevronRight, FileText, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { OnboardingStep } from "../onboarding-data";

type Props = {
  step: OnboardingStep;
  onComplete: () => void;
};

export function StepDocumentsInfo({ step, onComplete }: Props) {
  const navigate = useNavigate();

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="text-center">
        <p className="module-chip mx-auto">{step.icon} {step.title}</p>
        <h2 className="mt-4 font-display text-3xl text-foreground sm:text-4xl">
          Documentação Formal
        </h2>
      </div>

      <div className="gondwana-card mx-auto max-w-2xl p-8 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-border bg-primary/10">
          <FileText className="h-10 w-10 text-primary" />
        </div>
        <h3 className="mt-6 font-display text-2xl">Documentos obrigatórios</h3>
        <p className="mt-4 text-muted-foreground leading-relaxed">
          Existem documentos importantes que precisam da sua ciência formal.
          <br />
          Eles estão disponíveis na aba <strong className="text-foreground">Documentos</strong> do Hub.
        </p>
        <p className="mt-2 text-sm text-muted-foreground/70">
          É necessário ler e aceitar formalmente cada documento na aba correspondente.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Button
            onClick={() => navigate("/documentos")}
            size="lg"
            type="button"
            variant="outline"
          >
            <ExternalLink className="h-4 w-4" />
            Ir para Documentos
          </Button>
          <Button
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
    </div>
  );
}
