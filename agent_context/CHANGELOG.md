# CHANGELOG dos documentos de processo

## 2026-12-16 — Recomendações do desenvolvedor amigo: Blender, GSAP, Lenis e nova sequência 3D
Documento afetado: PRD.md, SDD.md, PLAN.md
Motivo: o Luiz trouxe a conversa de um amigo desenvolvedor e decidiu: "Siga as recomendações do meu amigo, desenvolvedor profissional; depois de criarmos o modelo 3D revemos a LP pois mudará o design todo". Recomendações: Three.js + GSAP ScrollTrigger + Lenis; modelo da palmilha criado no Blender e exportado em GLB com cada camada como malha independente; sequência montada → desmonta → explica cada camada → remonta → conversão; skill threejs-scroll (emiliodominguez/threejs-skills, MIT, lida antes e copiada para agent_context/skills/threejs-scroll). Isso substitui a decisão do briefing M1 (modelo gerado em código no three.js); o modelo continua reproduzível porque é gerado por script Python do Blender.
Impacto: PRD features 2 e 3 e fluxo de UX (rolagem suave, design em revisão, personalização a decidir); SDD stack, D-04, D-05, D-10, D-17, novo D-18 (Lenis), contrato do GLB, critérios F2 e F3 e dependências; PLAN reordenado: modelar-palmilha-blender substitui gerar-modelo-palmilha, e as tarefas novas ajustes/prototipo-vista-explodida e ajustes/revisao-design-lp vêm antes de qualquer página; fundacao/identidade-visual fica suspensa (trabalho preservado na branch prototipo/visual) e as fases conteudo, paginas, seo e qualidade serão revistas na revisão do design. Nenhuma tarefa concluída é desfeita (fundacao/estrutura-projeto continua válida). Pendência: instalar o Blender (o modo automático bloqueou o download; aguarda autorização do Luiz).

## 2026-12-16 — Luiz pede para aprovar o design
Documento afetado: PLAN.md
Motivo: durante a Etapa 5, o Luiz pediu: "Quando tiver o design do projeto me enviar para verificar e aprovar".
Impacto: duas tarefas novas na fase ajustes (origem pedido do usuário): aprovacao-identidade-visual (depois de fundacao/identidade-visual, antes do portão e da página) e aprovacao-design-pagina (depois de paginas/pagina-principal, antes do formulário, obrigado/404, SEO, 3D interativo e qualidade). Nenhuma tarefa concluída é afetada.

## 2026-12-16 — PRD aprovado com ajustes no gate (marca Plantea)
Documento afetado: PRD.md (e BRIEFING.md, PENDENCIAS.md, .agents/product-marketing.md)
Motivo: no gate PRD → SDD, o Luiz aprovou o PRD com o nome Plantea e sete ajustes: aviso de portfólio também no topo e junto ao formulário; mapa de apoio sem associação a dor ou doença; resposta neutra para "preciso de receita?"; método de medição dos 60 fps a definir no SDD; atributos, especificações e garantia num único bloco; imagens só de renders do modelo 3D (sem fotos de banco, muda o C2 do briefing); especificações fictícias aprovadas. Também definiu o link do portfólio, o repositório https://github.com/luizisss/plantea e o caminho base /plantea/ do GitHub Pages.
Impacto: SDD deve definir a medição dos 60 fps, o caminho base /plantea/ e o link do portfólio em um único ponto de configuração; o Plano não tem tarefa de seleção de fotos de banco; a copy usa as especificações aprovadas.
