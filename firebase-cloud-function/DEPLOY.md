# Deploy das Cloud Functions — Gondwana

## O que tem aqui
- `onDocumentAccepted` — envia e-mail (SendGrid) quando alguém aceita um documento interno.
- `scheduledNewsUpdate` — **roda todo dia às 06:00 (BRT)** e atualiza o Radar do Turismo lendo feeds RSS (Skift, Travelife, Embratur).
- `manualNewsUpdate` — endpoint HTTP para forçar a atualização do Radar a qualquer momento (útil para testar).

## Pré-requisitos
- Firebase CLI instalado (`npm i -g firebase-tools`)
- Projeto Firebase configurado e plano **Blaze** habilitado (necessário para Cloud Scheduler / chamadas HTTP externas)

## Passos

### 1. Copiar arquivos
Copie a pasta `firebase-cloud-function/` para `functions/` no seu projeto Firebase local.

### 2. Instalar dependências
```bash
cd functions
npm install
```

### 3. Configurar variáveis do SendGrid (apenas para e-mails)
```bash
firebase functions:config:set sendgrid.api_key="SG.SUA_API_KEY_AQUI"
firebase functions:config:set sendgrid.from_email="noreply@gondwanabrasil.com.br"
```

### 4. Deploy
```bash
firebase deploy --only functions
```

Na primeira vez o Firebase pede confirmação para criar o job no Cloud Scheduler — aceite.

### 5. Forçar atualização do Radar (opcional)
Após o deploy, abra no navegador (ou faça `curl`):
```
https://<region>-<project>.cloudfunctions.net/manualNewsUpdate
```
Resposta esperada: `{"ok":true,"updated":10}`

### 6. Regras do Firestore
Garanta que admins/Cloud Functions possam escrever em `news_radar` e que usuários autenticados possam ler:
```
match /news_radar/{id} {
  allow read: if request.auth != null;
  allow write: if false; // só Cloud Functions (admin SDK) escrevem
}
```

## Como mudar o horário
Edite em `index.js` a linha:
```js
.pubsub.schedule("0 6 * * *")   // cron — minuto hora dia mês diaSemana
.timeZone("America/Sao_Paulo")
```
Depois faça `firebase deploy --only functions:scheduledNewsUpdate`.
