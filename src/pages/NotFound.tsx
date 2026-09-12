import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <p className="boarding-label">Destino não encontrado</p>
        <h1 className="mt-4 font-display text-5xl text-foreground">404</h1>
        <p className="mt-3 text-muted-foreground">
          Ops! Essa rota não existe no terminal.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Voltar ao Hub
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
