import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";

export function ProtectedRoute() {
  const { isLoading, user, isProfileComplete } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="boarding-label">Verificação</p>
          <h1 className="mt-4 font-display text-3xl text-foreground">
            Conferindo sua sessão...
          </h1>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!isProfileComplete && location.pathname !== "/perfil") {
    return <Navigate to="/perfil?primeiroAcesso=1" replace />;
  }

  return <Outlet />;
}
