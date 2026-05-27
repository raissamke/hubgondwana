## Diagnóstico — Radar do Turismo vazio

O componente lê a coleção `news_radar` do Firestore. Se o array volta vazio, só existem 3 causas possíveis:

1. **A coleção `news_radar` está vazia** no Firestore (GitHub Action não populou)
2. **As regras do Firestore bloqueiam a leitura** (`permission-denied`)
3. **O usuário não está autenticado** ao abrir o Hub (regra exige `request.auth != null`)

## Como confirmar (1 minuto, você faz)

### Passo 1 — Checar se a coleção tem dados
1. Abra [Firebase Console](https://console.firebase.google.com/) → projeto `gondwana-12e71` → **Firestore Database**
2. Procure a coleção `news_radar` na raiz
3. **Se não existe / está vazia** → o GitHub Action não rodou com sucesso. Vá ao GitHub → aba **Actions** → workflow "Atualizar Radar do Turismo" → veja o último run. Me diga se aparece ✅ verde ou ❌ vermelho (e qual o erro do log se vermelho).

### Passo 2 — Checar as regras do Firestore
No Firebase Console → **Firestore Database** → aba **Regras**. Cole aqui o bloco que menciona `news_radar` (ou diga "não tem nada sobre news_radar").

A regra correta tem que ser:
```
match /news_radar/{id} {
  allow read: if request.auth != null;
  allow write: if false;
}
```

### Passo 3 — Erro no console do navegador
Abra o app no Hub logado, F12 → aba **Console** → me diga se aparece algo tipo `NewsRadar read error: FirebaseError: Missing or insufficient permissions`.

## Próximo passo (depende do que você reportar)

- **Coleção vazia + Action falhou** → corrijo o workflow (provavelmente secret faltando ou mal formatado)
- **Coleção vazia + Action verde** → adiciono log/forma de verificar onde o script falha silenciosamente
- **Permission denied** → te passo a regra correta para colar no Firestore
- **Sem auth** → ajusto o `NewsRadar` para tratar caso anônimo

Me responda os 3 passos acima e eu já entro com o fix específico.