export type LessonContentType = "video" | "slides" | "library" | "welcome" | "documents-info" | "completion";

export type LibraryDocument = {
  id: string;
  title: string;
  embedUrl: string;
  totalPages: number;
};

export type Lesson = {
  id: string;
  title: string;
  description: string;
  material: string;
  duration: string;
  /** Defaults to "video" */
  contentType?: LessonContentType;
  /** YouTube video ID */
  videoId?: string;
  /** Embed URL for slides/PDF content */
  embedUrl?: string;
  /** Total pages for EditorialViewer */
  totalPages?: number;
  /** Multiple documents for "library" type */
  libraryDocuments?: LibraryDocument[];
  /** Icon for display in sidebar */
  icon?: string;
};

export type Module = {
  id: string;
  title: string;
  summary: string;
  lessons: Lesson[];
};

export type FlattenedLesson = Lesson & {
  moduleId: string;
  moduleTitle: string;
  moduleSummary: string;
  globalIndex: number;
};

/** Convert Google Drive file URL to embeddable preview URL */
const driveEmbed = (fileId: string) =>
  `https://drive.google.com/file/d/${fileId}/preview`;

/** Convert Google Slides URL to embeddable URL */
const slidesEmbed = (presentationId: string) =>
  `https://docs.google.com/presentation/d/${presentationId}/embed?start=false&loop=false&delayms=3000`;

export const EMBARQUE_LESSON_IDS = [
  "welcome",
  "manifesto",
  "institucional",
  "documentacao",
  "impressos",
  "rh",
  "canais",
  "panorama",
] as const;

export const modules: Module[] = [
  {
    id: "embarque",
    title: "Módulo 1 — Ritual de Embarque",
    summary: "Acolhimento, cultura e embarque na jornada.",
    lessons: [
      {
        id: "welcome",
        title: "Boas-vindas",
        description: "Que alegria ter você aqui.",
        material: "",
        duration: "",
        contentType: "welcome",
        icon: "✨",
      },
      {
        id: "manifesto",
        title: "Manifesto",
        description: "Antes de tudo, queremos que você sinta quem somos.",
        material: "",
        duration: "08:32",
        contentType: "video",
        videoId: "e2ijM2cbTwM",
        icon: "🎥",
      },
      {
        id: "institucional",
        title: "Apresentação Institucional",
        description: "Que bom ter você na Gondwana!",
        material: "",
        duration: "~30 páginas",
        contentType: "slides",
        embedUrl: driveEmbed("1rBv_EXea2pKh8BQWt3lIgMLD_JHhUD7F"),
        totalPages: 30,
        icon: "📊",
      },
      {
        id: "documentacao",
        title: "Documentação Formal",
        description: "Existem documentos obrigatórios que precisam da sua ciência.",
        material: "",
        duration: "",
        contentType: "documents-info",
        icon: "📄",
      },
      {
        id: "impressos",
        title: "Impressos Fundamentais",
        description: "Materiais que contam nossa história e nosso impacto.",
        material: "",
        duration: "~110 páginas",
        contentType: "library",
        icon: "📚",
        libraryDocuments: [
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
        title: "RH",
        description: "Sessão administrativa — acordos e cultura interna.",
        material: "",
        duration: "~55 páginas",
        contentType: "library",
        icon: "🏢",
        libraryDocuments: [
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
        title: "Canais de Comunicação",
        description: "Onde falamos, como falamos e qual canal usar.",
        material: "",
        duration: "~15 páginas",
        contentType: "slides",
        embedUrl: slidesEmbed("1fCjiIJsjXA7q8z1A6yL5ANEttaBLVKEvwJ1m8JwT1FI"),
        totalPages: 15,
        icon: "💬",
      },
      {
        id: "panorama",
        title: "Panorama Geral",
        description: "Agora você oficialmente embarcou.",
        material: "",
        duration: "~10 páginas",
        contentType: "completion",
        embedUrl: slidesEmbed("14GW6a8EXsPLZzk1B0CYCtd2CM5pptD52"),
        totalPages: 10,
        icon: "🌎",
      },
    ],
  },
  {
    id: "gondwana",
    title: "Módulo Gondwana",
    summary: "Cultura, posicionamento e os fundamentos da jornada.",
    lessons: [
      {
        id: "gondwana-vision",
        title: "Fundamentos Gondwana",
        description:
          "Entenda a jornada interna de aprendizagem, o propósito da Gondwana e o comportamento esperado ao longo da plataforma.",
        material: "gondwana-fundamentos.pdf",
        duration: "08:32",
      },
      {
        id: "gondwana-playbook",
        title: "Narrativa e Proposta de Valor",
        description:
          "Aprenda a apresentar a Gondwana com clareza, conectar a narrativa central a cenários reais e fortalecer a conversa de descoberta.",
        material: "gondwana-proposta-valor.pdf",
        duration: "12:18",
      },
    ],
  },
  {
    id: "tools",
    title: "Módulo Ferramentas",
    summary: "Rituais, ferramentas e fluência operacional para execução diária.",
    lessons: [
      {
        id: "tools-stack",
        title: "Ferramentas Essenciais",
        description:
          "Mapeie o kit de ferramentas interno, descubra o fluxo ideal para cada atividade e pratique o caminho mais rápido para execução com confiança.",
        material: "ferramentas-essenciais.pdf",
        duration: "10:47",
      },
      {
        id: "tools-routine",
        title: "Mapa de Prospecção",
        description:
          "Construa uma rotina de prospecção repetível, combine pesquisa com priorização e identifique sinais que elevam a qualidade da conversão.",
        material: "mapa-de-prospeccao.pdf",
        duration: "09:56",
      },
    ],
  },
  {
    id: "sales",
    title: "Módulo Vendas",
    summary: "Cadência comercial, tratamento de objeções e confiança no fechamento.",
    lessons: [
      {
        id: "sales-discovery",
        title: "Diagnóstico Comercial",
        description:
          "Use perguntas consultivas, estruture uma conversa mais forte e revele as dores que aceleram o fechamento de negócios.",
        material: "diagnostico-comercial.pdf",
        duration: "13:05",
      },
      {
        id: "sales-final",
        title: "Fechamento e Próximos Passos",
        description:
          "Consolide a trilha de aprendizagem, conduza o fechamento com confiança e prepare a próxima etapa da jornada do cliente.",
        material: "fechamento-e-proximos-passos.pdf",
        duration: "11:21",
      },
    ],
  },
];

export const flattenedLessons: FlattenedLesson[] = modules
  .flatMap((module) =>
    module.lessons.map((lesson) => ({
      ...lesson,
      moduleId: module.id,
      moduleTitle: module.title,
      moduleSummary: module.summary,
    })),
  )
  .map((lesson, globalIndex) => ({
    ...lesson,
    globalIndex,
  }));

export const totalLessons = flattenedLessons.length;
export const firstLesson = flattenedLessons[0];
