import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const { isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="boarding-label">Autenticação</p>
          <h1 className="mt-4 font-display text-3xl text-foreground">
            Preparando embarque...
          </h1>
        </div>
      </div>
    );
  }

  return <Navigate to={user ? "/hub" : "/login"} replace />;
};

export default Index;
