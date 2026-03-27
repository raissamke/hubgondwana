import {
  Clock,
  Globe,
  Briefcase,
  CloudUpload,
  FileText,
  GraduationCap,
  ShoppingCart,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";

type Destination = {
  icon: React.ReactNode;
  label: string;
  description: string;
  href: string;
  external?: boolean;
};

const destinations: Destination[] = [
  {
    icon: <Clock className="h-5 w-5" />,
    label: "Bater Ponto",
    description: "Registrar jornada",
    href: "https://app.genyo.com.br/?aba=abaColaborador",
    external: true,
  },
  {
    icon: <Globe className="h-5 w-5" />,
    label: "Site Gondwana",
    description: "Portal institucional",
    href: "https://gondwanabrasil.com.br",
    external: true,
  },
  {
    icon: <Briefcase className="h-5 w-5" />,
    label: "Sistema Toogo",
    description: "Gestão operacional",
    href: "https://gondwana.toogo.in/",
    external: true,
  },
  {
    icon: <FolderCloud className="h-5 w-5" />,
    label: "Drive",
    description: "Arquivos compartilhados",
    href: "https://drive.google.com/drive/u/1/shared-with-me",
    external: true,
  },
  {
    icon: <FileText className="h-5 w-5" />,
    label: "Documentos",
    description: "Políticas e termos",
    href: "#",
  },
  {
    icon: <GraduationCap className="h-5 w-5" />,
    label: "Trilha",
    description: "Formação interna",
    href: "/platform",
  },
  {
    icon: <ShoppingCart className="h-5 w-5" />,
    label: "Compras",
    description: "Suprimentos",
    href: "#",
  },
  {
    icon: <RefreshCw className="h-5 w-5" />,
    label: "Revezamento",
    description: "Escala da equipe",
    href: "#",
  },
];

export function DepartureBoard() {
  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="font-display text-2xl text-foreground">
          🎫 Acessos do Terminal
        </h2>
      </div>

      <div className="grid grid-cols-4 gap-3 lg:grid-cols-8">
        {destinations.map((dest) => {
          const content = (
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-primary/5 text-primary transition-all duration-200 group-hover:bg-primary/10 group-hover:shadow-[0_0_12px_-3px_hsl(var(--primary)/0.3)]">
                {dest.icon}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {dest.label}
                </p>
                <p className="hidden truncate text-[10px] text-muted-foreground sm:block">
                  {dest.description}
                </p>
              </div>
            </div>
          );

          const baseClass =
            "group flex flex-col items-center rounded-xl border border-border bg-card p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow";

          if (dest.external) {
            return (
              <a
                key={dest.label}
                href={dest.href}
                target="_blank"
                rel="noopener noreferrer"
                className={baseClass}
              >
                {content}
              </a>
            );
          }

          if (dest.href === "#") {
            return (
              <div
                key={dest.label}
                className={`${baseClass} cursor-default opacity-60`}
              >
                {content}
              </div>
            );
          }

          return (
            <Link key={dest.label} to={dest.href} className={baseClass}>
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
