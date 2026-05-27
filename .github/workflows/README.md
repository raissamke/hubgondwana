# GitHub Actions — Atualização Automática do Radar do Turismo

O workflow `update-news.yml` roda **todos os dias às 06:00 BRT (09:00 UTC)** e popula a coleção `news_radar` no Firestore com as 10 notícias mais recentes dos feeds RSS (Skift, Travelife, Embratur).

100% gratuito — usa apenas GitHub Actions (free tier) e o plano Spark do Firebase.

## Configuração inicial (uma vez só)

### 1. Conectar o projeto Lovable ao GitHub
No Lovable, clique em **GitHub → Connect to GitHub** e crie/conecte o repositório.

### 2. Gerar o Service Account do Firebase
1. Acesse [Firebase Console](https://console.firebase.google.com/) → seu projeto
2. **Configurações do projeto** (engrenagem) → aba **Contas de serviço**
3. Clique em **Gerar nova chave privada** → baixa um arquivo `.json`
4. **Abra o arquivo** e copie todo o conteúdo JSON

### 3. Adicionar o secret no GitHub
1. No GitHub, abra o repositório → **Settings** → **Secrets and variables** → **Actions**
2. Clique em **New repository secret**
3. **Name:** `FIREBASE_SERVICE_ACCOUNT`
4. **Secret:** cole o conteúdo completo do JSON do passo 2
5. Salve

### 4. Testar manualmente
1. No GitHub, abra a aba **Actions** → workflow **Atualizar Radar do Turismo**
2. Clique em **Run workflow** → **Run workflow**
3. Aguarde ~30s e veja o log. Se aparecer "✓ Updated N items", funcionou.
4. Confira no app: o Radar deve mostrar as notícias atualizadas.

Pronto. A partir daí o workflow roda sozinho todo dia de manhã, sem custo.

## Trocar o horário

Edite o `cron` em `update-news.yml`. Formato: `minuto hora * * *` em **UTC**.
Exemplos:
- `0 9 * * *` → 06:00 BRT
- `0 12 * * *` → 09:00 BRT
- `0 21 * * *` → 18:00 BRT

## Segurança

- O service account fica criptografado nos GitHub Secrets — nunca aparece em logs.
- As regras do Firestore devem manter `news_radar` com `write` bloqueado para clientes (só o admin SDK escreve).
- O arquivo `/tmp/sa.json` é removido após cada execução.
