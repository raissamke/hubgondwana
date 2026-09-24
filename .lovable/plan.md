# Suporte a fotos HEIC no feed

## Implementação
- Reconhecer arquivos `.heic` e `.heif` mesmo quando o navegador não informar corretamente o tipo.
- Converter essas fotos para JPEG no próprio navegador antes de criar a prévia e enviar.
- Manter o limite atual de 8 MB e exibir uma mensagem clara se a conversão falhar.
- Preservar o comportamento atual para JPG, PNG, GIF e demais imagens aceitas.

## Validação
- Confirmar que a seleção HEIC produz uma prévia e fica pronta para publicação.
- Verificar que o projeto continua compilando sem erros.

## Detalhes técnicos
- Usar uma biblioteca de conversão HEIC compatível com navegadores.
- Alterar apenas o fluxo de anexos do Boletim de Bordo e a dependência necessária.
