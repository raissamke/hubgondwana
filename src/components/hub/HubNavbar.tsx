import { useState } from "react";
import { ChevronDown, ClipboardList, FileSpreadsheet, FileStack, LogOut, ShieldCheck, Users, UserCircle, Settings } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeToggle } from "@/components/theme-toggle";
import { BugReportDialog } from "@/components/hub/BugReportDialog";
import gondwanaIcon from "@/assets/gondwana-icon.png";

export function HubNavbar() {
  const { profile, isAdmin, isGestor, signOutUser } = useAuth();
  const location = useLocation();
  const [gestaoOpen, setGestaoOpen] = useState(false);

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

          {isGestor && (
            <DropdownMenu open={gestaoOpen} onOpenChange={setGestaoOpen}>
              <div
                onMouseEnter={() => setGestaoOpen(true)}
                onMouseLeave={() => setGestaoOpen(false)}
              >
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="ghost">
                    <Settings className="h-4 w-4" />
                    <span className="hidden sm:inline">Gestão</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  onMouseEnter={() => setGestaoOpen(true)}
                  onMouseLeave={() => setGestaoOpen(false)}
                  className="w-56"
                >
                  <DropdownMenuLabel>Painel de Gestão</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/pdis" className="cursor-pointer">
                      <ClipboardList className="mr-2 h-4 w-4" />
                      PDIs da Equipe
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/relatorio-leituras" className="cursor-pointer">
                      <FileSpreadsheet className="mr-2 h-4 w-4" />
                      Relatório de Leitura
                    </Link>
                  </DropdownMenuItem>

                  {isAdmin && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link to="/biblioteca-pdfs" className="cursor-pointer">
                          <FileStack className="mr-2 h-4 w-4" />
                          Biblioteca de PDFs
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="cursor-pointer">
                          <ShieldCheck className="mr-2 h-4 w-4" />
                          Painel Admin
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </div>
            </DropdownMenu>
          )}

          <Button asChild size="sm" variant="ghost">
            <Link to="/meu-pdi">
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Meu PDI</span>
            </Link>
          </Button>

          <Button asChild size="sm" variant="ghost">
            <Link to="/perfil">
              <UserCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Meu Perfil</span>
            </Link>
          </Button>

          <BugReportDialog />
          <ThemeToggle />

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
