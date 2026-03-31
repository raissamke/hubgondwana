import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

type Props = {
  onComplete: () => void;
};

export function StepWelcome({ onComplete }: Props) {
  const { profile } = useAuth();
  const firstName = profile?.name?.split(" ")[0] ?? "Explorador";

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center animate-fade-in">
      <span className="text-6xl">✨</span>
      <h1 className="mt-8 font-display text-4xl leading-tight text-foreground sm:text-5xl lg:text-6xl">
        Que alegria ter você
        <br />
        na Gondwana, <span className="text-primary">{firstName}</span>.
      </h1>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
        Respire. Essa jornada começa agora.
        <br />
        Você já faz parte.
      </p>
      <p className="mt-3 text-sm text-muted-foreground/70">
        Estamos felizes que você chegou. Prepare-se para conhecer a Gondwana por dentro — nossa cultura, nosso propósito e nosso jeito de caminhar juntos.
      </p>
      <Button
        className="mt-10"
        onClick={onComplete}
        size="xl"
        type="button"
        variant="hero"
      >
        Começar jornada!
      </Button>
    </div>
  );
}
