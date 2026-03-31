# Deploy da Cloud Function — Gondwana

## Pré-requisitos
- Firebase CLI instalado (`npm i -g firebase-tools`)
- Projeto Firebase configurado

## Passos

### 1. Copiar arquivos
Copie a pasta `firebase-cloud-function/` para `functions/` no seu projeto Firebase local.

### 2. Instalar dependências
```bash
cd functions
npm install
```

### 3. Configurar variáveis de ambiente
```bash
firebase functions:config:set sendgrid.api_key="SG.SUA_API_KEY_AQUI"
firebase functions:config:set sendgrid.from_email="noreply@gondwanabrasil.com.br"
```

### 4. Deploy
```bash
firebase deploy --only functions
```

### 5. Verificar
Após deploy, acesse um documento no Hub, clique em "Li e estou ciente" e verifique se o e-mail chega.

## Fluxo
```
Usuário clica "Li e estou ciente"
  → Firestore grava em document_acceptances
  → Cloud Function (onCreate) dispara
  → SendGrid envia e-mail de confirmação
```
