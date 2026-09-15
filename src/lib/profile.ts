export type UserProfile = {
  nickname: string;
  photoURL: string;
  /** Dia do aniversário (1-31). Opcional. */
  dia_aniversario: number | null;
  /** Mês do aniversário (1-12). Opcional. */
  mes_aniversario: number | null;
  /** Interruptor de exibição do aniversário no Hub. */
  mostrar_aniversario: boolean;
  education: string;
  department: Department;
  allergies: string;
  favoriteMusic: string;
  favoriteMovies: string;
  favoritePlaces: string;
  travelDream: string;
  travelTip: string;
};

/** Campos de texto renderizados genericamente na página de perfil. */
export type TextProfileField = Exclude<
  keyof UserProfile,
  "photoURL" | "dia_aniversario" | "mes_aniversario" | "mostrar_aniversario"
>;

export const DEPARTMENTS = [
  "Financeiro",
  "Marketing",
  "Produtos",
  "Operações",
  "Comercial",
  "Gestão",
] as const;

export type Department = (typeof DEPARTMENTS)[number] | "";

export const PROFILE_FIELDS: {
  key: TextProfileField;
  label: string;
  placeholder: string;
  type: "text" | "select" | "textarea";
  icon: string;
}[] = [
  { key: "nickname", label: "Apelido", placeholder: "Como gosta de ser chamado?", type: "text", icon: "😊" },
  { key: "education", label: "Formação", placeholder: "Ex: Turismo, Administração…", type: "text", icon: "🎓" },
  { key: "department", label: "Setor", placeholder: "Selecione seu setor", type: "select", icon: "🏢" },
  { key: "allergies", label: "Alergias ou restrições", placeholder: "Algo que devemos saber?", type: "text", icon: "⚠️" },
  { key: "favoriteMusic", label: "Músicas que ama", placeholder: "Artistas, gêneros, playlists…", type: "textarea", icon: "🎵" },
  { key: "favoriteMovies", label: "Filmes favoritos", placeholder: "Aqueles que assiste de novo…", type: "textarea", icon: "🎬" },
  { key: "favoritePlaces", label: "Lugares do Brasil que ama", placeholder: "Destinos que marcaram você", type: "textarea", icon: "📍" },
  { key: "travelDream", label: "Sonho de viagem", placeholder: "Para onde você ainda quer ir?", type: "textarea", icon: "✈️" },
  { key: "travelTip", label: "Dica de viagem", placeholder: "Compartilhe uma dica especial", type: "textarea", icon: "💡" },
];

export const emptyProfile: UserProfile = {
  nickname: "",
  photoURL: "",
  dia_aniversario: null,
  mes_aniversario: null,
  mostrar_aniversario: true,
  education: "",
  department: "",
  allergies: "",
  favoriteMusic: "",
  favoriteMovies: "",
  favoritePlaces: "",
  travelDream: "",
  travelTip: "",
};
