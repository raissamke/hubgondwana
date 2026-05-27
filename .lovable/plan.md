# Plano: CMS Admin para Trilhas, Onboarding e Documentos

Tornar todo o conteúdo institucional (Trilha de Conhecimento, Onboarding e Documentos Internos) editável apenas pelos admins (`marketing@`, `camila@`, `marina@`) através de um painel no `/admin`. Conteúdo passa a viver no Firestore; arquivos continuam sendo referenciados via link (YouTube, Google Slides, Google Drive) — sem upload de arquivos.

## 1. Migração de dados para Firestore

Criar 3 coleções:

- `content_modules` — módulos da Trilha (Gondwana, Ferramentas, Vendas…) com `order`, `title`, `summary`.
- `content_lessons` — aulas vinculadas a um módulo (`moduleId`, `order`, `title`, `description`, `contentType`, `videoId`/`embedUrl`/`libraryDocuments`, `duration`, `material`).
- `onboarding_steps` — passos do onboarding (`order`, `title`, `subtitle`, `type`, `icon`, `videoId`/`embedUrl`/`libraryItems`, `totalPages`).
- `internal_documents` — documentos obrigatórios (`order`, `title`, `description`, `embedUrl`, `totalPages`, `category`).

**Seed inicial:** script único que lê os arrays atuais (`gondwana-data.ts`, `onboarding-data.ts`, `documents.ts`) e popula o Firestore na primeira execução do admin (botão "Restaurar conteúdo padrão" no painel). Garante que nada é perdido na migração.

## 2. Camada de leitura (todos os usuários)

Substituir os imports estáticos por hooks que escutam Firestore em tempo real (`onSnapshot`, sem TanStack Query, conforme constraint do projeto):

- `useContentModules()` — devolve módulos + aulas ordenados.
- `useOnboardingSteps()` — devolve passos ordenados.
- `useInternalDocuments()` — devolve documentos ordenados.

Enquanto carrega, mostra skeleton. Tipos (`Module`, `Lesson`, `OnboardingStep`) permanecem iguais para minimizar refactor nos componentes existentes (`GondwanaLearningExperience`, `Onboarding`, `Documents`).

## 3. Painel Admin — nova aba "Conteúdo"

Refatorar `/admin` em abas (`Tabs` shadcn):

- **Equipe** (já existe — progresso dos usuários).
- **Trilha de Conhecimento** (novo).
- **Onboarding** (novo).
- **Documentos** (novo).

### 3.1 Trilha de Conhecimento
- Lista de módulos com drag-and-drop para reordenar (`@dnd-kit/sortable`).
- Botão "Novo módulo" → dialog com título e resumo.
- Cada módulo expande mostrando suas aulas, também reordenáveis por drag.
- Botão "Nova aula" → dialog com:
  - Título, descrição, duração, nome do material.
  - Tipo: `video` / `slides` / `library`.
  - Campos condicionais: YouTube ID (vídeo), link Google Slides/Drive (slides), lista dinâmica de documentos (library) com título + link + total de páginas.
- Editar / excluir aula e módulo com confirmação.
- Parser inteligente: ao colar uma URL completa do YouTube ou Google Slides/Drive, extrai automaticamente o ID.

### 3.2 Onboarding
- Lista ordenável dos passos.
- Editor com os mesmos campos de aula + ícone (emoji) + subtítulo + tipo (`welcome`, `video`, `slides`, `documents-info`, `library`, `completion`).
- Aviso visual quando o passo é `welcome`/`completion` (campos de mídia opcionais).

### 3.3 Documentos Internos
- Lista ordenável com título, descrição, categoria, link de embed, total de páginas.
- Criar / editar / excluir.

## 4. Segurança

- Todas as escritas usam `isAdminEmail(user.email)` no client.
- Firestore Security Rules (entregar como bloco para o usuário colar no console do Firebase):

```
match /content_modules/{id} { allow read: if request.auth != null; allow write: if request.auth.token.email in ['marketing@gondwanabrasil.com.br','camila@gondwanabrasil.com.br','marina@gondwanabrasil.com.br']; }
// idem para content_lessons, onboarding_steps, internal_documents
```

## 5. Detalhes técnicos

- **Dependência nova:** `@dnd-kit/core` + `@dnd-kit/sortable` para reordenação.
- **Estrutura de arquivos:**
  - `src/lib/content-store.ts` — CRUD genérico Firestore + helpers de parsing de URL.
  - `src/hooks/useContentModules.ts`, `useOnboardingSteps.ts`, `useInternalDocuments.ts`.
  - `src/components/admin/ContentTrailEditor.tsx`
  - `src/components/admin/OnboardingEditor.tsx`
  - `src/components/admin/DocumentsEditor.tsx`
  - `src/components/admin/LessonFormDialog.tsx` (reutilizado)
  - `src/components/admin/SortableList.tsx` (wrapper de dnd-kit)
- `gondwana-data.ts`, `onboarding-data.ts`, `documents.ts` viram **fallback/seed defaults**, não mais fonte de verdade.
- `flattenedLessons` e `totalLessons` passam a ser derivados do estado runtime (memo) em vez de constantes exportadas — ajustar consumidores (`Admin.tsx`, `GondwanaLearningExperience`).
- Progresso do usuário continua usando os mesmos IDs de aula. IDs gerados via `crypto.randomUUID()` para conteúdo novo; conteúdo migrado mantém o ID atual para não invalidar progresso já registrado.

## 6. Ações manuais do usuário

Após implementação, será necessário:
1. Abrir o `/admin` uma vez para disparar o seed inicial das coleções.
2. Colar as regras de segurança do Firestore no console do Firebase.
