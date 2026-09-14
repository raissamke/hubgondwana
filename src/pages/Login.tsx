import { Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { CanalEscutaDialog } from "@/components/auth/CanalEscutaDialog";
import gondwanaIcon from "@/assets/gondwana-icon.png";

const Login = () => {
  const { isLoading, signInWithGoogle, user } = useAuth();

  if (!isLoading && user) {
    return <Navigate to="/hub" replace />;
  }

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error: any) {
      console.error("Erro real do Google login:", error);
      toast({
        title: "Falha no login com Google",
        description: error?.message || "Erro desconhecido",
      });
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4">
      <CanalEscutaDialog />

      <section className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-soft sm:p-10">
        <img
          src={gondwanaIcon}
          alt="Gondwana"
          className="mx-auto h-14 w-14 object-contain"
        />
        <p className="boarding-label mt-5">Terminal Interno</p>
        <h1 className="mt-4 font-display text-3xl leading-tight text-foreground sm:text-4xl">
          Gondwana Hub
        </h1>
        <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
          Seu voo interno começa aqui. Faça login para acessar o terminal da equipe.
        </p>
        <Button
          className="mt-8 w-full"
          disabled={isLoading}
          variant="default"
          size="lg"
          onClick={handleSignIn}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary-foreground/20 bg-primary-foreground/10 text-sm font-bold">
            G
          </span>
          <span>{isLoading ? "Preparando embarque..." : "Entrar com Google"}</span>
        </Button>
      </section>
    </div>
  );
};

export default Login;
