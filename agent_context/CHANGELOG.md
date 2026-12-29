# CHANGELOG dos documentos de processo

## 2026-12-29 — Segunda fase aprovada, construída e publicada no endereço de teste
Documento afetado: PRD.md, SDD.md (D-19 a D-24), PLAN.md (Fase: painel), projeto/FICHA.md
Motivo: o Luiz aprovou por voz o escopo, o repositório privado do painel e os testes reais na web com backup e restauração.
Impacto: a página nova vive em `apps/plantea` do repositório do painel; este repositório guarda a primeira fase. O site no ar não mudou. Faltam o teste do Luiz, a revisão de segurança e o "pode publicar" para trocar o endereço.

## 2026-12-28 — Proposta da segunda fase escrita em PRD, SDD e PLAN
Documento afetado: PRD.md (Segunda fase), SDD.md (D-19 a D-24), PLAN.md (Fase: painel), projeto/FICHA.md
Motivo: o Luiz pediu para preencher os documentos e vai abrir um chat novo só para o painel.
Impacto: nenhum no site. As seções estão marcadas como proposta; a construção espera a aprovação dele.

## 2026-12-28 — Só o Cloudflare, custo zero e painel confirmado lá
Documento afetado: PRD.md (Hospedagem, Custo, Portabilidade), SDD.md (D-15 e referências à hospedagem), README.md, projeto/FICHA.md, projeto/PROPOSTA-FASE-2-PAINEL.md
Motivo: o Luiz, por voz, sobre o site do GitHub: "Pode derrubar." e "Mantém só o do Cloudflare."; sobre custos: "eu não quero que tenha nenhum custo pra mim"; e "é direto no Cloudflare também, que nem tem os outros projetos. É tudo lá."
Impacto: GitHub Pages desligado; o workflow virou só testes e build. O endereço público saiu do repositório, porque contém parte do e-mail do Luiz, e fica no `.env`. Registros anteriores que citam luizisss.github.io/plantea são históricos.

## 2026-12-28 — Site também no Cloudflare
Documento afetado: SDD.md (dependências externas), README.md, projeto/FICHA.md
Motivo: o Luiz pediu, por voz: "Pode subir o projeto no ar, no Cloudflare também, aí depois a gente começa a trabalhar em cima do painel administrativo."
Impacto: o mesmo build responde nos dois endereços; o GitHub Pages continua no ar e como endereço canônico. Conferido no Cloudflare: links e formulário 15/15 em Chromium, Firefox e WebKit, 404 e 3D em 1440 e 390 sem erro de console. A cópia é publicada por comando, não a cada merge.

## 2026-12-28 — Travada da abertura dentro da meta e verificação de segurança feita
Documento afetado: projeto/qa/desempenho.md, projeto/qa/RELATORIO.md, PLAN.md (portao-desempenho, workflow-pages, ativar-pages-e-conferir)
Motivo: o Luiz pediu para corrigir os pontos que ficaram em aberto. O Semgrep já estava instalado (D:/Dev/mise); o registro de que faltava estava errado.
Impacto: a preparação do 3D cede a página entre os passos, sem mudar a cena; TBT mediano de 307 para 136 ms, e a exceção de TBT foi encerrada. `criarEscaneamento` passou a ser assíncrona. Rodadas isoladas acima de 1 s seguem sem causa provada.

## 2026-12-27 — Imagens do site refeitas e comando de renders corrigido
Documento afetado: projeto/qa/desempenho.md (comparação do ambiente de luz)
Motivo: ao refazer as imagens com o tecido novo, `npm run renders` gravou todas vazias e terminou sem erro. O giro pelo arrasto (PR #17) passou a ser exigido pela encenação, e a página de render não o informava. A mesma página também perdia a deformação dos usos corrida e trabalho. A comparação anterior do ambiente de luz ("idêntica em 13 renders") passou por essa página e foi descartada.
Impacto: as 39 imagens e a `og.jpg` foram refeitas e conferidas; o comando agora falha se um render sair vazio. A comparação do ambiente foi repetida com a palmilha visível: diferença máxima de 1 nível em 255. O servidor de desenvolvimento repetia `/plantea/` no endereço das imagens do HTML e as mostrava quebradas; corrigido em `vite.config.js`, sem mudar o build.

## 2026-12-27 — Portões de qualidade fechados com exceções
Documento afetado: PLAN.md (qualidade/portao-desempenho, portao-visual-copy-e-nicho, portao-final)
Motivo: a skill `design-taste-frontend` foi instalada (commit 033b4aa, fora do git) e os verificadores rodaram. O `gate.mjs` só avalia página começada pelo processo dela. Os FAIL do `consistency.mjs` são regras de estilo que contrariam o design aprovado, menos um defeito real de foco no teclado, corrigido. O TBT caiu de 3.216 para 307 ms, ainda acima de 200.
Impacto: os critérios `GATE: PASS`, `consistency.mjs` sem FAIL e TBT ≤ 200 ms não foram cumpridos. Foram aceitos como exceção pelo orquestrador, porque o Luiz pediu para aplicar o que fosse melhor para o projeto; ele pode reabrir qualquer um. Os limites não mudaram. A fase publicacao fica liberada até o "pode publicar".

## 2026-12-27 — Luiz aprova design, copy e celular, com dois ajustes
Documento afetado: SDD.md (D-04, D-05, D-07, contratos), PLAN.md (ajustes/aprovacao-design-pagina), COPY.md (seção 17)
Motivo: o Luiz viu a página no computador e no celular e aprovou. Pediu uma tela de carregamento, porque a página trava um pouco ao abrir, e um 3D menos pixelizado.
Impacto: tela de carregamento de até 4 s; canvas com o dobro da densidade; texturas do tecido em 2048 e limite do GLB de 1,5 para 2 MB; luz pronta em `ambiente.bin`, que precisa ser refeita (`npm run ambiente`) quando a versão do three.js mudar; formato `medio` para 768 a 1199 px.

## 2026-12-26 — Lighthouse reprova por causa da inicialização do 3D
Documento afetado: PLAN.md (qualidade/portao-desempenho)
Motivo: performance 70 e TBT de 3.216 ms, contra os limites de 90 e 200 ms; LCP (1,2 s) e CLS (0) passam. A compilação dos sombreadores virou assíncrona e deixou de travar a página, mas ligar a GPU e gerar o ambiente de luz ainda custam cerca de 400 ms cada. Só a checagem de WebGL, sem o 3D, já dá TBT de 1.150 ms na simulação.
Impacto: D-07 (3D sozinho depois do `load`) e o limite de TBT não cabem juntos. Nenhum dos dois foi mudado: o Luiz decide entre aceitar a exceção e iniciar o 3D na primeira interação (`qa/desempenho.md`). O portão final espera essa decisão.

## 2026-12-26 — Painel administrativo para a segunda fase e continuação da qualidade
Documento afetado: nenhum ainda (PRD e SDD na segunda fase)
Motivo: por voz, o Luiz pediu para continuar o projeto sem esperar por ele, parando só para seguir à próxima etapa ou aprovar o design. Disse que o design, visto por cima, está ok a princípio, e que o Painel Admin Universal (`D:/ClaudeCode/projetos/painel-admin-universal`) já funciona e pode ser integrado na segunda fase.
Impacto: a qualidade segue até o portão final. `ajustes/aprovacao-design-pagina` continua aberta, porque a olhada rápida não é a aprovação formal. O painel fica para a segunda fase: o PRD o põe fora de escopo, e ele usa Astro, Cloudflare Workers, R2 e Neon, enquanto a Plantea é estática no GitHub Pages. Integrar exige rever PRD e SDD, inclusive a hospedagem, com aprovação do Luiz.

## 2026-12-21 — Desempenho da vista explodida: a causa era carga na máquina
Documento afetado: PLAN.md
Motivo: o diagnóstico de `ajustes/desempenho-vista-explodida` não achou defeito na página. Com a CPU 4× mais lenta, o trabalho de JS por quadro (laço da cena e ScrollTrigger) fica com mediana de 2 a 4 ms e p95 de 5 a 10 ms, contra um orçamento de 16,7 ms. Os rótulos só escrevem `transform` e `opacity`, sem ler layout. Os sombreadores já são aquecidos (`prepararSombreadores`). Nas execuções ruins, os quadros de 33 ms continuavam com a densidade em 0,60; logo, a queda de densidade é consequência e não causa. Com 6 processos `node` em laço ocupando a CPU, o medidor reprovou nos dois trechos; sem carga, voltou a passar. Com a máquina em repouso, o orquestrador conferiu 3 execuções seguidas aprovadas: p95 de 16,8 a 16,9 ms, densidade 1,50 e nenhum degrau do modo leve.
Impacto: a tarefa é concluída sem mudança de código. O medidor segue com os limites aprovados (D-14) e deve rodar com a máquina em repouso, sem outros Chromes, builds ou agentes ocupando CPU ou GPU. Ficam como opção, não aplicadas por mexerem em D-08/D-14: exigir duas janelas ruins seguidas para descer a densidade, ou fazer o medidor repetir o trecho quando a causa for o ambiente.

## 2026-12-19 — Correção de desempenho descoberta pelo medidor de quadros
Documento afetado: PLAN.md
Motivo: o `npm run medir:quadros`, recém-criado, reprovou a vista explodida em 2 de 3 execuções normais (mediana 59,9 fps, p95 33 ms contra o limite de 20 ms), sem o modo leve entrar; o topo passa sempre.
Impacto: nova tarefa `ajustes/desempenho-vista-explodida`, executada antes da fase de qualidade. O medidor é integrado como está, porque cumpre o próprio critério (roda, imprime os dois trechos e reprova com `?lento`). Decisão sobre o modo leve: conta como aprovação, com aviso no terminal e no JSON.

## 2026-12-19 — visualizador-3d: gesto sem zoom e roteiro da página
Documento afetado: SDD.md (D-06, D-05)
Motivo: ao ligar a experiência 3D na página real, a palmilha acompanha a rolagem pela página inteira; não existe um visualizador parado onde botões de zoom façam sentido. O orquestrador aceitou a decisão do implementador, sob a delegação do Luiz registrada abaixo.
Impacto: D-06 fica com giro por arrasto só no topo, sem zoom e sem equivalente por teclado (decorativo). Os textos dos botões do visualizador no COPY.md aprovado ficam sem uso; o Luiz pode pedir a volta deles na revisão do design. D-05 ganha as poses de personalização, mapa de apoio, especificações e perguntas. Pontos para `ajustes/aprovacao-design-pagina`: no celular, nas passagens entre seções longas (fim de "para quem é", começo de especificações) a palmilha cruza o texto e a sombra de contato fica solta abaixo dela; no close da cobertura os rótulos se sobrepõem um pouco; CLS na entrada do 3D não medido.

## 2026-12-19 — Luiz delega de novo a execução, com o design em espera
Documento afetado: PLAN.md
Motivo: por voz, o Luiz disse: "continue trabalhando no projeto, siga para as demais áreas. Dê preferência a executar sem me consultar, apenas me retorne quando for para continuar o projeto em um novo chat. Quanto ao design, você pode trabalhar em cima dele, porém, quando for para revisar, você pausa e segue nas demais funções".
Impacto: vale a mesma regra da entrada "Luiz delega as aprovações durante a noite". O orquestrador aprova as tarefas pelos critérios de "pronto" e segue a ordem do plano. `ajustes/aprovacao-design-pagina` fica aberta para o Luiz, e as tarefas seguintes avançam sobre a página montada. Continuam dependendo do Luiz: ativar o GitHub Pages e qualquer push forçado. O orquestrador só volta ao Luiz quando o trabalho chegar a um ponto de continuar num chat novo.

## 2026-12-19 — Reconciliação na retomada: COPY.md escrito fora da ordem
Documento afetado: PLAN.md
Motivo: na verificação da Etapa 0, `agent_context/projeto/COPY.md` (299 linhas, marcado "escrito e revisado, aguardando aprovação") existia sem commit, enquanto `conteudo/copy-paginas` e `conteudo/revisao-copy` seguem `pendente` no PLAN e `modelo-3d/gerar-renders`, anterior na ordem, também. `ajustes/manter-3d-sempre` estava marcada concluída sem commit; build, 83/83 de unidade e 21/21 do protótipo reconferidos e confirmados.
Impacto: `manter-3d-sempre` é integrada agora. O COPY.md fica como rascunho de `copy-paginas`: a ordem do plano é retomada por `gerar-renders`, e o rascunho é conferido contra os critérios de `copy-paginas`/`revisao-copy` quando elas forem executadas, antes de mudar o status delas.

## 2026-12-19 — Luiz delega as aprovações durante a noite
Documento afetado: PLAN.md
Motivo: o Luiz escreveu: "Continue trabalhando e aprovando as etapas. Estou indo dormir agora e não poderei te acompanhar, siga codando tudo, o design analiso quando acordar, mas para não perder a noite, foque no restante".
Impacto: o orquestrador aprova as tarefas pelos critérios de "pronto" do plano e segue a ordem de execução sem esperar resposta. `conteudo/aprovacao-copy` passa a ser aprovação provisória do orquestrador (copy e renders), sujeita à revisão do Luiz. `ajustes/aprovacao-design-pagina` fica aberta para o Luiz ao acordar; as tarefas que dependem dela (formulário, obrigado/404, SEO, visualizador 3D, qualidade) avançam sobre a página montada e são refeitas no que o Luiz pedir. Não entram sem o Luiz: ativar o GitHub Pages (`publicacao/aprovacao-publicacao` e `ativar-pages-e-conferir`) e qualquer push forçado. Ambiente: as skills `copywriting`, `copy-editing` e `design-taste-frontend` não estão instaladas nesta máquina; a copy segue as regras da fábrica (05a, 08) e o `product-marketing.md`, e os portões que usam scripts da `design-taste-frontend` são declarados como não verificados se ela continuar ausente.

## 2026-12-17 — Estrutura de seções aprovada e plano replanejado
Documento afetado: PRD.md, SDD.md, PLAN.md
Motivo: o orquestrador propôs a estrutura final das seções a partir do PRD e da experiência aprovada (faixa de aviso, topo, como funciona, personalização, por dentro, mapa de apoio, para quem é, especificações e garantia, perguntas frequentes, chamada final com formulário, rodapé; sem seção de manifesto), com a personalização em que o arco muda por botões de uso. O Luiz respondeu: "Aprovado, pode seguir com essa estrutura".
Impacto: PRD: features 3, 5, 6 e 9 revistas, feature 16 (personalização) nova, caminho do visitante com a ordem das seções. SDD: D-05 com as poses de personalização, mapa de apoio, especificações, perguntas frequentes e chamada com formulário; contrato do GLB com os alvos de deformação `uso_corrida` e `uso_trabalho`; critérios F5, F9 e F16. PLAN: revisao-design-lp e aprovacao-identidade-visual concluídas; identidade-visual reativada com a direção E; nova tarefa modelo-3d/variacoes-uso-palmilha; gerar-renders, visualizador-3d, copy-paginas e pagina-principal revistas; ordem de execução refeita. A troca de cor e de tamanho continua fora de escopo.

## 2026-12-17 — Design da direção E aprovado sobre a experiência 3D
Documento afetado: PRD.md, SDD.md, PLAN.md
Motivo: o Luiz viu `amostras/experiencia-design.html` (direção E aplicada sobre a experiência 3D, com as correções de desempenho e de visual), mostrou ao amigo desenvolvedor por um link temporário (ngrok, já desligado) e respondeu: "meu amigo já viu, pode desligar e o design está aprovado".
Impacto: PRD: "Design em revisão" vira "Design aprovado" (direção E). SDD: contrato de iniciarExperiencia3d com aparencia, aoQuadrosBaixos e quadrosMinimos; D-08 item 5 implementado (aquecimento de 0,5 s, a página decide o recuo, `?3d=sempre` só nas amostras); D-05 registra o close do logotipo, a seção das camadas com 4,5 telas, a luz rasante, os pontos aditivos, a ausência de MSAA, a densidade que volta a subir e o fundo roxo. PLAN: ajustes/design-sobre-experiencia-3d concluída; ajustes/revisao-design-lp passa a cobrir só a estrutura das seções e o replanejamento das fases seguintes. A amostra entrou no build com noindex e deve sair antes da publicação.

## 2026-12-17 — Protótipo da experiência 3D aprovado; design por cima com correções
Documento afetado: PLAN.md, SDD.md
Motivo: o Luiz viu o protótipo rodando e respondeu: "O movimento e o 3D estão ótimos, apenas senti o site um pouco travado... Apenas precisamos aplicar o design agora em cima para ver como ficará e você corrigir os pontos restantes que mencionou". Os pontos restantes são os que o orquestrador apontou ao mostrar o protótipo: cobertura branca com pouco contraste, close da EVA fraco, nuvem de pontos sem brilho, falta de brilho na linha de luz, close do logotipo fora do roteiro, recuo abaixo de 40 fps não implementado.
Impacto: PLAN: ajustes/prototipo-vista-explodida concluída; nova tarefa ajustes/design-sobre-experiencia-3d (direção E sobre a experiência + correções + desempenho) antes de ajustes/revisao-design-lp. SDD: contrato do módulo passa a ser iniciarExperiencia3d (src/js/experiencia-3d.js) em vez de iniciarVisualizador; D-05 registra as decisões do protótipo (sticky no lugar do pin, alturas pelo roteiro, densidade adaptativa, Lenis e menu desligados no movimento reduzido; arrasto de D-06 adiado para modelo-3d/visualizador-3d).

## 2026-12-17 — Roteiro 3D da página inteira no nível das referências
Documento afetado: PRD.md, SDD.md, PLAN.md
Motivo: ao ver a amostra da direção E, o Luiz disse que o site estava "pouco interativo", com modelo 3D e animações fracos e "bem distante das referências". Ele mandou o chat do amigo (PDF), os links (eiaye.io/imersao, demo Exploded 3D da Goodhandover, skills awwwards-3d e cinematic-3d-website) e o prompt sugerido. O orquestrador estudou as referências (capturas da rolagem da eiaye e da Goodhandover, leitura das duas skills) e propôs um roteiro: a palmilha acompanha a página inteira; efeito de escaneamento; vista explodida presa com closes de cada material; close gigante da colmeia; modelo com acabamento de produto (costura, perfuração, poros, colmeia com profundidade, logotipo gravado); luz de estúdio. O Luiz respondeu "Aprovado".
Impacto: PRD Features 2 e 3 e fluxo de UX; SDD D-04 (acabamento), D-05 (coreografia da página inteira), D-06 (inclinação pelo cursor), D-09 (movimento reduzido) e critério F3; PLAN: nova tarefa modelo-3d/detalhar-acabamento-palmilha e a tarefa ajustes/prototipo-vista-explodida ampliada para a experiência 3D da página inteira, construída e aprovada antes do design (cores e letras). A direção visual E (síntese de B e D) fica como base provisória, sem aprovação.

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
