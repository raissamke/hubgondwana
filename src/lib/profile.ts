export type UserProfile = {
  nickname: string;
  photoURL: string;
  age: string;
  education: string;
  department: Department;
  allergies: string;
  favoriteMusic: string;
  favoriteMovies: string;
  favoritePlaces: string;
  travelDream: string;
  travelTip: string;
};

export const DEPARTMENTS = [
  "Financeiro",
  "Marketing",
  "Produtos",
  "Comercial",
  "Gestão",
] as const;

export type Department = (typeof DEPARTMENTS)[number] | "";

export const PROFILE_FIELDS: {
  key: keyof UserProfile;
  label: string;
  placeholder: string;
  type: "text" | "select" | "textarea";
  icon: string;
}[] = [
  { key: "nickname", label: "Apelido", placeholder: "Como gosta de ser chamado?", type: "text", icon: "😊" },
  { key: "age", label: "Idade", placeholder: "Ex: 28", type: "text", icon: "🎂" },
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
  age: "",
  education: "",
  department: "",
  allergies: "",
  favoriteMusic: "",
  favoriteMovies: "",
  favoritePlaces: "",
  travelDream: "",
  travelTip: "",
};
