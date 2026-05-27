export type LessonContentType = "video" | "slides" | "library";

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
  /** Optional URL (Google Drive, etc.) for the complementary material download/preview */
  materialUrl?: string;
  duration: string;
  /** Defaults to "video" */
  contentType?: LessonContentType;
  /** YouTube video id (for type "video"). If empty, a placeholder is used. */
  videoId?: string;
  /** Embed URL for a non-YouTube video source (e.g. Google Drive). Takes precedence over videoId. */
  videoEmbedUrl?: string;
  /** Embed URL for slides/PDF content */
  embedUrl?: string;
  /** Total pages for EditorialViewer */
  totalPages?: number;
  /** Multiple documents for "library" type */
  libraryDocuments?: LibraryDocument[];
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

export const modules: Module[] = [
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
