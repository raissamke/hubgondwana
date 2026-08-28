import {
  Clock,
  Globe,
  Briefcase,
  FileText,
  GraduationCap,
  ShoppingCart,
  RefreshCw,
  DoorOpen,
  BookOpen,
  BarChart3,
  ClipboardCheck,
  CalendarDays,
} from "lucide-react";
import { Link } from "react-router-dom";

type Destination = {
  icon: React.ReactNode;
  label: string;
  description: string;
  href: string;
  external?: boolean;
  disabled?: boolean;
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
    icon: <FileText className="h-5 w-5" />,
    label: "Documentos",
    description: "Políticas e termos",
    href: "/documentos",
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
    href: "https://docs.google.com/spreadsheets/d/1IvrlrH2IWXbpeugEkkjXJnYQAGwBejqfFzrMBLPEfEY/edit?gid=1471754970#gid=1471754970",
    external: true,
  },
  {
    icon: <RefreshCw className="h-5 w-5" />,
    label: "Revezamento",
    description: "Escala da equipe",
    href: "https://docs.google.com/spreadsheets/d/1xQPOF_e06tDt8IUzEy5qPupcGX8xUapr0gTbm2PyLpo/edit?gid=0#gid=0",
    external: true,
  },
  {
    icon: <DoorOpen className="h-5 w-5" />,
    label: "Reserva | Salas",
    description: "Salas de reunião",
    href: "/reservas",
  },
  {
    icon: <BookOpen className="h-5 w-5" />,
    label: "Plantão (Playbook)",
    description: "Procedimentos operacionais",
    href: "https://script.google.com/a/macros/gondwanabrasil.com.br/s/AKfycbwqmv1s2RAfWPWi81bNKoJ6BDWkSzOBl7pme3Uov7Ib5MxzLpH5nMrEPOAtDbad-bph/exec",
    external: true,
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    label: "Indicadores (Operações FIT)",
    description: "Métricas da operação",
    href: "https://script.google.com/a/macros/gondwanabrasil.com.br/s/AKfycbzAmW8xWBzEs6TPYC8GMHzVFUjFYSV_O-BYbXxkWcaG_B1gcbmYfXGT-yz6dTkuoEB8/exec",
    external: true,
  },
  {
    icon: <ClipboardCheck className="h-5 w-5" />,
    label: "Reconfirmações (Dashboard)",
    description: "Acompanhamento de reservas",
    href: "https://script.google.com/a/macros/gondwanabrasil.com.br/s/AKfycbzoU7nC1zMdHDRNNHfceDoQgwO-iKh1JC3spSRWRJUfDN4nI99WWBlPg5TInpJELMj4Hw/exec",
    external: true,
  },
  {
    icon: <CalendarDays className="h-5 w-5" />,
    label: "Feriados (Calendário)",
    description: "Calendário de feriados",
    href: "https://sites.google.com/gondwanabrasil.com.br/feriados/in%C3%ADcio",
    external: true,
  },
];

export function DepartureBoard() {
  return (
    <section className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
      <div className="mb-1">
        <h2 className="font-display text-2xl text-foreground">
          🎫 Acessos do Terminal
        </h2>
        <p className="text-sm text-muted-foreground">
          Tudo que você precisa para operar o dia.
        </p>
      </div>

      <div className="mt-4 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
        {destinations.map((dest) => {
          const content = (
            <div className="flex h-full w-full flex-col items-center justify-start gap-2 text-center">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-primary/5 text-primary transition-all duration-200 group-hover:bg-primary/10 group-hover:shadow-[0_0_12px_-3px_hsl(var(--primary)/0.3)]">
                {dest.icon}
              </span>
              <div className="w-full">
                <p className="text-sm font-semibold leading-tight text-foreground line-clamp-2">
                  {dest.label}
                </p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground line-clamp-2">
                  {dest.description}
                </p>
              </div>
            </div>
          );

          const baseClass =
            "group flex h-full min-h-[140px] flex-col items-center justify-start rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-glow";


          if (dest.disabled) {
            return (
              <div
                key={dest.label}
                className={`${baseClass} cursor-default opacity-60`}
              >
                {content}
              </div>
            );
          }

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
