export type OnboardingStepType =
  | "welcome"
  | "video"
  | "slides"
  | "documents-info"
  | "library"
  | "completion";

export type LibraryItem = {
  id: string;
  title: string;
  embedUrl: string;
  totalPages?: number;
};

export type OnboardingStep = {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  type: OnboardingStepType;
  icon: string;
  /** YouTube video ID (for type "video") */
  videoId?: string;
  /** Google Drive/Slides embed URL (for type "slides") */
  embedUrl?: string;
  /** Total pages for EditorialViewer */
  totalPages?: number;
  /** Library items (for type "library") */
  libraryItems?: LibraryItem[];
};

/** Convert Google Drive file URL to embeddable preview URL */
const driveEmbed = (fileId: string) =>
  `https://drive.google.com/file/d/${fileId}/preview`;

/** Convert Google Slides URL to embeddable URL */
const slidesEmbed = (presentationId: string) =>
  `https://docs.google.com/presentation/d/${presentationId}/embed?start=false&loop=false&delayms=3000`;

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "welcome",
    number: 1,
    title: "Boas-vindas",
    subtitle: "Que alegria ter você aqui.",
    type: "welcome",
    icon: "✨",
  },
  {
    id: "manifesto",
    number: 2,
    title: "Manifesto",
    subtitle: "Antes de tudo, queremos que você sinta quem somos.",
    type: "video",
    icon: "🎥",
    videoId: "e2ijM2cbTwM",
  },
  {
    id: "institucional",
    number: 3,
    title: "Apresentação Institucional",
    subtitle: "Que bom ter você na Gondwana!",
    type: "slides",
    icon: "📊",
    embedUrl: driveEmbed("1rBv_EXea2pKh8BQWt3lIgMLD_JHhUD7F"),
    totalPages: 30,
  },
  {
    id: "documentacao",
    number: 4,
    title: "Documentação Formal",
    subtitle: "Existem documentos obrigatórios que precisam da sua ciência.",
    type: "documents-info",
    icon: "📄",
  },
  {
    id: "impressos",
    number: 5,
    title: "Impressos Fundamentais",
    subtitle: "Materiais que contam nossa história e nosso impacto.",
    type: "library",
    icon: "📚",
    libraryItems: [
      {
        id: "livro-alma",
        title: "Livro da Alma",
        embedUrl: driveEmbed("1lHMABW4VD_Yq6W-9VcjMiL2zYlshImEN"),
        totalPages: 40,
      },
      {
        id: "revista-andanca",
        title: "Revista Andança",
        embedUrl: driveEmbed("1HFqw69nF5RlENYOIirF_7tUsnNpZgRl8"),
        totalPages: 30,
      },
      {
        id: "relatorio-impacto",
        title: "Relatório de Impacto",
        embedUrl: driveEmbed("1aWpZHtYhYtz-RnYPxKnoBfG5QGtcsKyX"),
        totalPages: 25,
      },
      {
        id: "brochure",
        title: "Brochure",
        embedUrl: driveEmbed("1KRsYi5jxxYgsAoZ943UJeKF8r_28ZXkL"),
        totalPages: 15,
      },
    ],
  },
  {
    id: "rh",
    number: 6,
    title: "RH",
    subtitle: "Sessão administrativa — acordos e cultura interna.",
    type: "library",
    icon: "🏢",
    libraryItems: [
      {
        id: "acordos-casa-gond",
        title: "Acordos Casa Gond",
        embedUrl: driveEmbed("1nosArpG_B4hx83bg3_uqrXgT-pVbm9oe"),
        totalPages: 10,
      },
      {
        id: "cultura-home-office",
        title: "Cultura Home Office",
        embedUrl: driveEmbed("18dCuPN2sgJh32ytCGPAY_euWBsMy1X4v"),
        totalPages: 10,
      },
      {
        id: "acordos-gondwana",
        title: "Acordos Gondwana Brasil",
        embedUrl: driveEmbed("1G1JVa0-p7BCdvMDV1ik5P1UTKRQtbXfI"),
        totalPages: 15,
      },
      {
        id: "apresentacao-rh",
        title: "Apresentação RH",
        embedUrl: slidesEmbed("15Er0RLI6D6fa1PEYP4KtN6nouhXupq2dXTzdmDIvpE8"),
        totalPages: 20,
      },
    ],
  },
  {
    id: "canais",
    number: 7,
    title: "Canais de Comunicação",
    subtitle: "Onde falamos, como falamos e qual canal usar.",
    type: "slides",
    icon: "💬",
    embedUrl: slidesEmbed("1fCjiIJsjXA7q8z1A6yL5ANEttaBLVKEvwJ1m8JwT1FI"),
    totalPages: 15,
  },
  {
    id: "panorama",
    number: 8,
    title: "Panorama Geral",
    subtitle: "Agora você oficialmente embarcou.",
    type: "completion",
    icon: "🌎",
    embedUrl: slidesEmbed("14GW6a8EXsPLZzk1B0CYCtd2CM5pptD52"),
    totalPages: 10,
  },
];

export const TOTAL_ONBOARDING_STEPS = ONBOARDING_STEPS.length;
