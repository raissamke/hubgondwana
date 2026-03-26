import {
  Globe,
  Briefcase,
  FolderOpen,
  FileText,
  GraduationCap,
} from "lucide-react";
import { Link } from "react-router-dom";

type Destination = {
  icon: React.ReactNode;
  gate: string;
  label: string;
  description: string;
  href: string;
  external?: boolean;
};

const destinations: Destination[] = [
  {
    icon: <Globe className="h-5 w-5" />,
    gate: "GATE 01",
    label: "Nosso Site",
    description: "Gondwana Brasil — turismo sustentável e responsável.",
    href: "https://gondwanabrasil.com.br",
    external: true,
  },
  {
    icon: <Briefcase className="h-5 w-5" />,
    gate: "GATE 02",
    label: "Sistema Toogo",
    description: "Plataforma operacional e gestão de reservas.",
    href: "https://gondwana.toogo.in/",
    external: true,
  },
  {
    icon: <FolderOpen className="h-5 w-5" />,
    gate: "GATE 03",
    label: "Drive Compartilhado",
    description: "Arquivos, apresentações e recursos da equipe.",
    href: "https://drive.google.com/drive/u/1/shared-with-me",
    external: true,
  },
  {
    icon: <FileText className="h-5 w-5" />,
    gate: "GATE 04",
    label: "Documentos",
    description: "Políticas internas e termos — em breve.",
    href: "#",
  },
  {
    icon: <GraduationCap className="h-5 w-5" />,
    gate: "GATE 05",
    label: "Trilha do Conhecimento",
    description: "Sua jornada de aprendizagem gamificada.",
    href: "/platform",
  },
];

export function DepartureBoard() {
  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-2xl text-foreground">
          Painel de Embarque
        </h2>
        <p className="boarding-label hidden sm:block">Acesso rápido</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.map((dest) => {
          const content = (
            <>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-primary/5 text-primary">
                  {dest.icon}
                </span>
                <div className="min-w-0">
                  <p className="boarding-label">{dest.gate}</p>
                  <p className="truncate font-display text-lg text-foreground">
                    {dest.label}
                  </p>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {dest.description}
              </p>
            </>
          );

          if (dest.external) {
            return (
              <a
                key={dest.gate}
                href={dest.href}
                target="_blank"
                rel="noopener noreferrer"
                className="departure-card"
              >
                {content}
              </a>
            );
          }

          if (dest.href === "#") {
            return (
              <div
                key={dest.gate}
                className="departure-card cursor-default opacity-60"
              >
                {content}
              </div>
            );
          }

          return (
            <Link key={dest.gate} to={dest.href} className="departure-card">
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
