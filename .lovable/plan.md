# Plano — Documentos Internos editáveis pelo admin + correção da ciência

## 1. Corrigir "Erro ao registrar ciência"

Hoje a ciência é gravada em `document_acceptances` com o ID `${userId}_${documentId}` (`src/lib/documents.ts`). A causa exata ainda não está confirmada — as duas hipóteses são regras do Firestore bloqueando a escrita nessa coleção ou falha silenciosa de rede.

Ações:
- Exibir no `toast` a mensagem real do erro (`err.code` / `err.message`) em vez do texto genérico, para identificar na hora se é `permission-denied`.
- Se for permissão (mais provável), aplicar no Firebase Console a regra:

```text
match /document_acceptances/{id} {
  allow read: if request.auth != null;
  allow create: if request.auth != null
                && request.resource.data.userId == request.auth.uid;
  allow update, delete: if false;
}
```

- Manter o envio de e-mail via EmailJS exatamente como está (dispara após a gravação bem-sucedida).

## 2. Documentos internos gerenciáveis pelo admin

Hoje a lista de documentos é fixa no código (array `DOCUMENTS`). Passa a vir do Firestore.

- Nova coleção `internal_documents`: `{ id, title, driveUrl, embedUrl, version, order, createdAt, updatedAt }`.
- `src/lib/documents.ts`: substituir `getDocuments()` por assinatura em tempo real (`onSnapshot`, ordenada por `order`) + funções `createDocument`, `updateDocument`, `deleteDocument`. Se a coleção estiver vazia, usar os 2 documentos atuais como fallback/semente inicial.
- Normalizar o link do Drive para URL de `/preview` automaticamente (mesmo padrão já usado no editor de trilha).

## 3. Interface de administração

Na própria página `/documentos`, visível apenas para admin (`isAdmin` do `useAuth`):
- Botão **Adicionar documento** abrindo um Dialog com: título, link do Drive, versão.
- Em cada card: botões **Editar** (mesmo Dialog preenchido) e **Excluir** (AlertDialog de confirmação).
- Validação com zod: título 1–120 chars; link precisa ser URL válida do `drive.google.com`; versão inteira ≥ 1.
- Ao aumentar a versão de um documento, as ciências antigas continuam registradas, mas o card volta a aparecer como "Pendente" (comparação por `documentId + versão`).

## 4. Regras do Firestore (aplicar no Console)

```text
match /internal_documents/{id} {
  allow read: if request.auth != null;
  allow write: if request.auth.token.email in [
    "marketing@gondwanabrasil.com.br",
    "camila@gondwanabrasil.com.br",
    "marina@gondwanabrasil.com.br"
  ];
}
```

## Arquivos afetados
- `src/lib/documents.ts` — CRUD + snapshot em tempo real, normalização de link
- `src/pages/Documents.tsx` — ações de admin, dialogs, mensagem de erro detalhada
