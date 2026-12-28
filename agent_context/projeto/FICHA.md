# Ficha do projeto

- Projeto: LP Ortopedia (landing page da Plantea, palmilha sob medida fictícia; portfólio e estudo)
- Família: Site (sufixo dos arquivos: a)
- Partes de outras famílias (projeto misto): nenhuma
- Etapa atual: 8. Entrega (concluída em 2026-12-28); segunda fase (painel) em preparação
- Última etapa concluída: 8. Entrega (2026-12-28)
- Fase do plano em andamento: nenhuma; todas concluídas
- Próximo passo (novo chat, só para o painel): mostrar ao Luiz a proposta de PRD § Segunda fase, SDD D-19 a D-24 e PLAN § Fase: painel, e pedir a aprovação. Pergunta em aberto: o código pode ir para o repositório do painel (D-19)? Só depois, a tarefa app-astro. Decidido por ele: Cloudflare, custo zero, sem GitHub Pages.
- Ambiente: Blender 4.5.10 LTS portátil em D:/Dev/blender-4.5.10-windows-x64 (a variável BLENDER não está definida: aponte-a para o blender.exe dessa pasta antes de `npm run modelo`). Node em C:/Program Files/nodejs, fora do PATH desta sessão do editor. Meça desempenho com a máquina em repouso.
- Observação: pasta do projeto é LP_ortopedia (já existia, aberta pelo Luiz), em vez de site-lp-ortopedia
- Repositório: https://github.com/luizisss/plantea (público; origin da main). Regra do Luiz: commit e push ao fim de cada etapa aprovada, sem perguntar de novo; nunca push forçado. Site só no Cloudflare desde 2026-12-28 (GitHub Pages desligado a pedido do Luiz); publica-se com `npm run publicar:cloudflare`, e o endereço está no `.env` local

## O que ler em cada etapa (skill fabrica-de-projetos)

| Etapa | Arquivos de references/ |
|---|---|
| 1. Briefing | 01-questionario.md, 01a-modulo-sites.md, 02-tipos-de-projeto.md, 02a-*.md |
| 2. PRD | 03-documentos.md (seção PRD) |
| 3. SDD | 03-documentos.md (seção SDD), 02a-*.md |
| 4. Plano | 04-plano.md, 04a-*.md |
| 5. Construção | 05-construcao.md, 05a-*.md |
| 6. Qualidade | 06-qualidade.md, 06a-*.md, 08-lgpd-e-nichos.md |
| 7. Publicação | 07-publicacao-entrega.md (seção Publicação) |
| 8. Entrega | 07-publicacao-entrega.md (seção Entrega) |

Projeto misto: acrescente nas linhas os arquivos com o sufixo das outras partes.

## Histórico de etapas
| Etapa | Concluída em | Aprovação do Luiz |
|---|---|---|
| 1. Briefing | 2026-12-16 | Briefing completo enviado pelo Luiz; pediu para seguir à Etapa 2 |
| 2. PRD | 2026-12-16 | Aprovado com ajustes (marca Plantea; ver agent_context/CHANGELOG.md) |
| 3. SDD | 2026-12-16 | Aprovado sem ajustes ("ok") |
| 4. Plano | 2026-12-16 | Aprovado sem ajustes ("Aprovado") |
| 5. Construção | 2026-12-27 | Design, copy e celular aprovados ("o design tá bem aprovado"), com tela de carregamento e 3D mais nítido aplicados |
| 6. Qualidade | 2026-12-27 | Fechada pelo orquestrador sob a delegação do Luiz ("faz ali o que tu achar que é o melhor para este projeto"); exceções em qa/RELATORIO.md |
| 7. Publicação | 2026-12-28 | "Publica e eu testo."; depois do teste: "o celular está aprovado também, não identifiquei nenhum erro ali. Tudo certo." (por voz) |
| 8. Entrega | 2026-12-28 | README pronto. Sem manual, acessos nem custos: projeto próprio de portfólio, só com a conta do GitHub |
