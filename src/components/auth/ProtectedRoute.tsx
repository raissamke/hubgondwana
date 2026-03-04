import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";

export function ProtectedRoute() {
  const { isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="gondwana-app min-h-screen">
        <main className="container flex min-h-screen items-center justify-center py-8">
          <section className="gondwana-shell w-full max-w-md px-6 py-10 text-center sm:px-10 sm:py-14">
            <p className="module-chip mx-auto w-fit">Auth</p>
            <h1 className="mt-6 font-display text-3xl">Checking your session...</h1>
          </section>
        </main>
      </div>
    );
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
