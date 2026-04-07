import { LogOut, ShieldCheck, Users, UserCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import gondwanaIcon from "@/assets/gondwana-icon.png";

const ADMIN_EMAIL = "marketing@gondwanabrasil.com.br";

export function HubNavbar() {
  const { profile, user, signOutUser } = useAuth();
  const location = useLocation();

  const isAdmin = user?.email === ADMIN_EMAIL;
  const firstName = profile?.name?.split(" ")[0] ?? "Usuário";

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between">
        <Link to="/hub" className="flex items-center gap-2.5">
          <img src={gondwanaIcon} alt="Gondwana" className="h-7 w-7 object-contain" />
          <span className="font-display text-lg text-foreground">
            Gondwana Hub
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <Button asChild size="sm" variant="ghost">
            <Link to="/tripulacao">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Tripulação</span>
            </Link>
          </Button>

          <Button asChild size="sm" variant="ghost">
            <Link to="/perfil">
              <UserCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Meu Perfil</span>
            </Link>
          </Button>

          {isAdmin && (
            <Button asChild size="sm" variant="ghost">
              <Link to="/admin">
                <ShieldCheck className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          )}

          <span className="hidden text-sm text-muted-foreground md:inline">
            {firstName}
          </span>

          {profile?.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={firstName}
              className="h-8 w-8 rounded-full border border-border object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-primary/10 font-display text-xs text-primary">
              {firstName[0]?.toUpperCase()}
            </div>
          )}

          <Button
            size="sm"
            variant="ghost"
            onClick={() => void signOutUser()}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
