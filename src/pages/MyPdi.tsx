import { Navigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";

export default function MyPdi() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/pdis/${user.uid}`} replace />;
}
