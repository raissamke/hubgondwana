import { Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import gondwanaIcon from "@/assets/gondwana-icon.png";

const Login = () => {
  const { isLoading, signInWithGoogle, user } = useAuth();

  if (!isLoading && user) {
    return <Navigate to="/platform" replace />;
  }

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      toast({
        title: "Falha no login com Google",
        description: "Permita o popup e tente novamente.",
      });
    }
  };

  return (
    <div className="gondwana-app min-h-screen">
      <main className="container flex min-h-screen items-center justify-center py-8">
        <section className="gondwana-shell mx-auto w-full max-w-2xl px-6 py-10 text-center sm:px-10 sm:py-14">
          <div className="mx-auto flex h-16 w-16 animate-float items-center justify-center rounded-[1.5rem] border border-border/70 bg-accent/60 shadow-glow overflow-hidden">
            <img src={gondwanaIcon} alt="Gondwana" className="h-10 w-10 object-contain" />
          </div>
          <p className="module-chip mt-6">Plataforma interna de aprendizagem</p>
          <h1 className="mt-6 font-display text-4xl leading-tight sm:text-5xl">
            Trilha de Aprendizagem Gondwana
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Uma jornada moderna e gamificada para onboarding interno, domínio de ferramentas e confiança em vendas.
          </p>
          <Button
            className="mt-10 w-full"
            disabled={isLoading}
            variant="google"
            size="xl"
            onClick={handleSignIn}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-panel text-sm font-display">
              G
            </span>
            <span>{isLoading ? "Carregando sessão..." : "Entrar com Google"}</span>
          </Button>
        </section>
      </main>
    </div>
  );
};

export default Login;
