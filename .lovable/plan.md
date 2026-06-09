# Plano

## 1. Ajustes em "Acessos do Terminal" (`src/components/hub/DepartureBoard.tsx`)
- Remover o card **Drive** da lista `destinations`.
- Reorganizar o grid para exibir os botões em **2 linhas** com boa distribuição:
  - Mobile: 2 colunas
  - Tablet (sm): 3 colunas
  - Desktop (lg+): 4 colunas (resultando em 2 linhas de 4 com os 8 itens restantes — Bater Ponto, Site, Toogo, Documentos, Trilha, Compras, Revezamento, Reserva Salas; admins ganham um 9º card "Biblioteca PDF" que entra na 3ª linha ou se ajusta automaticamente).
- Adicionar **card condicional** visível só para admins (`isAdmin` via `useAuth`): "Biblioteca | PDFs" → `/biblioteca-pdfs`, com ícone `BookOpen` ou `FileStack`.

## 2. Nova página: Biblioteca de PDFs (`src/pages/PdfLibrary.tsx`)
- Rota nova `/biblioteca-pdfs` em `src/App.tsx`, dentro de `ProtectedRoute`.
- **Acesso**: leitura liberada para qualquer usuário logado; ações de adicionar/excluir só para `isAdmin`.
- **Layout**: HubNavbar + container com título "Biblioteca | PDFs", botão "Adicionar PDF" (admin) e grid de cards (nome do documento + botão "Abrir" que abre o link do Drive em nova aba; admin vê também botão excluir com confirmação).
- **Formulário (admin)**: Dialog com:
  - Campo `nome` (zod: 1–120 chars, trim)
  - Campo `linkDrive` (zod: URL válida do `drive.google.com`)
  - Salvar grava em Firestore.
- **Persistência (Firestore)**: nova coleção `pdfLibrary` com documentos `{ id, nome, linkDrive, createdAt, createdBy, createdByName }`. Listagem em tempo real via `onSnapshot` ordenada por `createdAt desc`.
- **Validação**: schema zod no client antes de gravar; mensagens de erro via `toast`.
- **Confirmação de exclusão**: `AlertDialog` reutilizando o padrão usado em RoomReservations.

## 3. Regras do Firestore (instrução para o usuário)
Adicionar à console do Firebase a regra:
```
match /pdfLibrary/{doc} {
  allow read: if request.auth != null;
  allow write: if request.auth != null && request.auth.token.email == 'marketing@gondwanabrasil.com.br';
}
```
(O usuário precisa colar manualmente — manteremos a checagem `isAdmin` também no client para UX.)

## Arquivos afetados
- `src/components/hub/DepartureBoard.tsx` — remover Drive, ajustar grid, card admin condicional
- `src/pages/PdfLibrary.tsx` — novo
- `src/App.tsx` — registrar rota `/biblioteca-pdfs`
- (memória) atualizar `mem://features/terminal-access-panel` para refletir remoção do Drive e adição da Biblioteca PDF
