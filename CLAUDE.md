# CLAUDE.md — LP Ortopedia

Instruções para qualquer instância de IA que trabalhar neste projeto. Leia antes de fazer qualquer mudança.

## Processo deste projeto

Este projeto é desenvolvido com a disciplina PRD → SDD → Plano de Implementação → Execução (skill `orquestrador-projeto`), com o conteúdo de cada etapa guiado pela skill `fabrica-de-projetos`. Antes de qualquer mudança, leia nesta ordem:
- `agent_context/projeto/FICHA.md` — etapa atual, onde parou e o que ler em cada etapa.
- `agent_context/PRD.md` — o que o projeto é, para quem, e por quê.
- `agent_context/SDD.md` — arquitetura e decisões técnicas.
- `agent_context/PLAN.md` — tarefas, status, o que já foi feito e o que falta.
- `agent_context/CHANGELOG.md` — mudanças relevantes em qualquer um dos três acima, com motivo e impacto.

Para retomar numa sessão nova: "continuar o projeto".

## Documentação técnica

`README.md` (raiz) e `/docs` documentam o projeto em si — objetivo, stack, como rodar e demais operação. Leia antes de assumir como o projeto funciona ou roda.

## Skills deste projeto

`agent_context/skills/` é onde **todas** as skills usadas neste projeto vivem — e onde qualquer skill nova deve ser colocada, nunca solta na raiz. O mapa das skills instaladas nesta máquina está em `agent_context/projeto/SKILLS.md`. Antes de estruturar qualquer desenvolvimento novo (feature, correção grande, retomada de trabalho parado), verifique se a skill `orquestrador-projeto` está disponível ali (ou já instalada no ambiente) e use-a em vez de agir sem processo — ela é quem mantém PRD/SDD/PLAN/README coerentes entre si e sabe retomar de onde este projeto parou.
