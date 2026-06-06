# Módulos colapsáveis na sidebar da trilha

## O que muda

Na sidebar da trilha (`GondwanaSidebar.tsx`), cada módulo passa a aparecer **fechado por padrão**, mostrando só o título + resumo + um chevron. As aulas só aparecem quando o usuário clica no módulo para expandir.

Além disso, o "Módulo 0 — Ritual de Embarque" é renomeado para **"Onboarding | Novos Colaboradores"**.

## Detalhes técnicos

Arquivo: `src/components/gondwana/GondwanaSidebar.tsx`

1. Adicionar estado local `openModules: Record<string, boolean>` controlando qual módulo está expandido. Todos começam `false` (fechados).
2. Envolver cada bloco de módulo (incluindo o Módulo 0 / Onboarding) num botão de cabeçalho clicável que faz toggle, com ícone `ChevronDown` rotacionando quando aberto.
3. A lista de aulas (`module.lessons.map(...)`) e os passos do onboarding (`ONBOARDING_STEPS.map(...)`) só renderizam quando `openModules[moduleId] === true`.
4. Trocar o texto `"Módulo 0 — Ritual de Embarque"` por `"Onboarding | Novos Colaboradores"`. Subtítulo mantido.
5. Opcional (UX): se a aula ativa pertence a um módulo, abrir esse módulo automaticamente na primeira renderização para o usuário ver onde está.

Nenhuma mudança em lógica de progresso, desbloqueio ou dados — só apresentação.
