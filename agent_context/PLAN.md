# Plano de Implementação — LP Ortopedia (marca fictícia "Plantea")

Derivado de: agent_context/SDD.md (versão aprovada em 2026-12-16)

**Status: aprovado pelo Luiz em 2026-12-16, sem ajustes. Reordenado em 2026-12-16** pelas recomendações do desenvolvedor amigo (ver `agent_context/CHANGELOG.md`): modelo 3D no Blender e protótipo da vista explodida primeiro, depois a revisão do design da LP com o Luiz. As tarefas das fases conteudo, paginas, seo e qualidade serão revistas nessa revisão (ajustes/revisao-design-lp) antes de começar.

## Política de git (porte Pequeno, SDD § Porte)

- GitHub Flow: uma branch por tarefa a partir de `main`, no padrão da skill `git-workflow` (`feature/{fase}-{nome-da-tarefa}`; correção: `fix/…`), commits em Conventional Commits, PR obrigatório e squash-merge em `main`, seguido de `git push`. Nunca push forçado.
- Revisão de um segundo agente antes do merge: opcional no porte Pequeno. **Obrigatória** em tarefa de risco alto (área sensível; aqui, só o pipeline de publicação).
- Atualizações de `agent_context/` (status das tarefas, ficha) vão no mesmo PR da tarefa.
- Remoto: `origin` = https://github.com/luizisss/plantea (público). O Pages só é ativado na fase `publicacao`, com aprovação do Luiz.

## Convenções dos comandos

- `<taste>` = `C:/Users/luizs/.claude/skills/design-taste-frontend` (pasta registrada em `agent_context/projeto/SKILLS.md`).
- `<pagina>` = `dist/index.html` depois de `npm run build` (e `dist/obrigado/index.html`, `dist/404.html` quando indicado).
- `<kind>` = `product`; `<categoria>` = "palmilha sob medida impressa em 3D"; `<acao>` = "Quero a minha".
- "Servido em `/plantea/`" = `npm run preview`, que serve o `dist/` no caminho base (porta 4173).
- Docker: n/a (PRD, execução nativa). Conteúdo editável: n/a (PRD, sem painel). Os dois campos valem para todas as tarefas abaixo e não são repetidos.

## Tarefas

### Fase: fundacao

#### estrutura-projeto — Projeto Vite com as três páginas e a configuração única
- Origem: planejada
- Descrição: criar `package.json` (scripts `dev`, `build`, `preview`, `test:unidade`), `vite.config.js` com `base` e entradas HTML vindos de `site.config.js`, o plugin `transformIndexHtml` dos marcadores `%BASE%`, `%SITE_URL%`, `%PORTFOLIO_URL%`, `%TITULO%`, `%DESCRICAO%`, e esqueletos de `index.html`, `obrigado/index.html`, `404.html` (com `lang="pt-BR"`), a estrutura de pastas do SDD e o three.js como dependência.
- Rastreável a: SDD § Camadas e padrão arquitetural (estrutura de arquivos); D-01, D-02, D-03; Contratos § `site.config.js`
- Classificação: { complexidade: complexa, risco: baixo } — primeira tarefa da fase; define contrato (`site.config.js` e marcadores) de que outras tarefas dependem
- Classificação da mudança: comportamental
- Critério de "pronto": `npm ci && npm run build` sem erro gera `dist/index.html`, `dist/obrigado/index.html` e `dist/404.html`; `grep -rE "%[A-Z_]+%" dist` não encontra nada; os `<script>`/`<link>` do `dist/` começam com `/plantea/`; `npm run test:unidade` roda (pode ter zero testes).
- Dependências: nenhuma
- Execução: sequencial (cria o lockfile)
- Status: concluída (2026-12-16; build, marcadores, caminho base e 6 testes de unidade verificados pelo orquestrador; duplicidade não verificada: jscpd ausente)

#### identidade-visual — Tokens, fonte local e logotipo
- Origem: planejada
- Descrição: *(revista em 2026-12-17)* passar a direção E aprovada para a base do site: tokens de cor (roxo #2A1650, névoa #F7F5FB, coral #FF6A3D, verde #1F4D3A e derivados), tipografia (Anton nos títulos, Fraunces itálico na palavra de destaque, DM Sans no texto; os arquivos já estão em `public/fontes/` com as licenças OFL), espaçamento e raio em `src/estilos/`, extraídos de `amostras/experiencia-design.css` sem mudar o resultado visual; `preload` das fontes, `font-display: swap` e fontes de recuo com `size-adjust`; logotipo "Plantea" em SVG (palavra em Anton mais um símbolo simples).
- Rastreável a: SDD D-11, D-13; PRD Features 13 e Fluxo de UX (sensação, tema claro)
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": arquivo de tokens em `src/estilos/`; `npm run build && npm run preview` e, na página aberta, nenhuma requisição a domínio externo (conferido pela aba de rede ou por `node <taste>/scripts/shoot.mjs`); o logotipo SVG tem `<title>` com "Plantea".
- Dependências: fundacao/estrutura-projeto
- Execução: sequencial (estilos de base compartilhados)
- Status: concluída (2026-12-17; build, 58/58 testes de unidade e 15/15 testes do protótipo verificados pelo orquestrador; fontes servidas em /plantea/fontes/, nenhum domínio externo em CSS/HTML além dos links de conteúdo, tokens da amostra idênticos aos de src/estilos/tokens.css (a amostra passa a importá-los). Logotipo em public/marca/plantea.svg com <title>Plantea</title>; a palavra está em <text>, então como arquivo cai em Impact e precisa virar paths antes de uso fora de SVG inline. Valores de size-adjust calibrados à mão, CLS ainda não medido; duplicidade e segredo em diff não verificados: sem Python na máquina)

#### armar-portao-visual — Portão visual armado
- Origem: planejada
- Descrição: armar o portão da `design-taste-frontend` para a página principal.
- Rastreável a: SDD § Critérios de aceitação (Acessibilidade, Compatibilidade); fábrica 04a
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": `node <taste>/scripts/gate.mjs --start <pagina> --kind product --category "palmilha sob medida impressa em 3D" --primary "Quero a minha"` na pasta do projeto informa o portão armado.
- Dependências: fundacao/identidade-visual, ajustes/aprovacao-identidade-visual
- Execução: sequencial
- Status: concluída (2026-12-17; `gate.mjs --start dist/index.html --kind product ...` rodado pelo orquestrador: "a build is already open here (round 0 of 3); now checking dist/index.html". Nenhum arquivo versionado muda: o estado fica em .taste-skill/, ignorado pelo git; status registrado no PR da tarefa seguinte)

### Fase: modelo-3d

#### modelar-palmilha-blender — Modelo GLB gerado por script no Blender
- Origem: pedido do usuário
- Descrição: escrever `modelo/palmilha.py` (Blender 4.5 LTS, modo sem janela) que gera as três camadas com contorno real, arco, concha do calcanhar, espessuras de D-04, bordas arredondadas, materiais PBR (TPU com trama, EVA, tecido) e as âncoras, e exporta `public/modelos/palmilha.glb`; script `npm run modelo`; `src/3d/modelo/carregar.js` (`carregarPalmilha`); teste de inspeção do GLB com `node --test`.
- Rastreável a: agent_context/CHANGELOG.md, entrada "Recomendações do desenvolvedor amigo"; SDD D-04, Contratos § Modelo GLB, Critério F2
- Classificação: { complexidade: complexa, risco: baixo } — primeira tarefa da fase; define contrato (GLB e nomes) de que outras tarefas dependem; resolve ponto de decisão arquitetural (D-04)
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run modelo` gera o GLB sem erro; `npm run test:unidade` passa com a inspeção do GLB (três malhas e três âncoras com os nomes do contrato, espessura somada 6 mm ± 0,3 no calcanhar e 3 mm ± 0,3 na frente, comprimento 0,27 m ± 0,01, até 60 mil triângulos, até 1,5 MB); capturas do modelo montado e aberto em `shots/` conferidas pelo orquestrador.
- Dependências: fundacao/estrutura-projeto; Blender instalado na máquina (aguarda autorização do Luiz)
- Execução: sequencial (instala a biblioteca de leitura de glTF: lockfile)
- Status: concluída (2026-12-16; GLB de 966 KB, 32 598 triângulos, 24/24 testes e build verificados pelo orquestrador; pontos fracos para ajustar depois da revisão do design: concha do calcanhar pouco visível, contorno e ponta a refinar, moiré na trama do tecido, riscos na colmeia com luz lateral)

#### refinar-forma-palmilha — Corrigir contorno, concha, arco e texturas do modelo
- Origem: pedido do usuário ("Corrija o que for necessário antes", 2026-12-17, ao ver as prévias do modelo)
- Descrição: ajustar `modelo/palmilha.py` para corrigir os pontos fracos registrados em modelar-palmilha-blender: calcanhar com fim arredondado (hoje quase reto); ponta afunilada com o ápice do lado do dedão e o lado lateral descendo em diagonal do 5º metatarso aos dedos (hoje arco largo e simétrico); concha do calcanhar visível de lado (hoje 7 mm só na beirada); arco medial menos exagerado para tirar a cara de "colher"; trama do tecido mais grossa e com menos contraste (sem moiré); colmeia sem riscos claros com luz lateral. Acrescentar teste da altura da concha. Regerar o GLB e as prévias.
- Rastreável a: SDD D-04, Contratos § Modelo GLB, Critério F2
- Classificação: { complexidade: moderada, risco: baixo } — muda só parâmetros e geometria do gerador; o contrato do GLB (nomes, espessuras, comprimento, limites) não muda
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run modelo` gera o GLB sem erro; `npm run test:unidade` passa com todas as medidas do contrato mantidas e com o teste novo (o topo da cobertura junto à borda do calcanhar fica pelo menos 10 mm acima do centro do calcanhar); `npm run build` passa; prévias regeradas (montado, aberto, topo, calcanhar) conferidas pelo orquestrador: calcanhar arredondado, ponta afunilada para o lado do dedão, concha visível de lado, tecido sem faixas, colmeia sem riscos claros.
- Dependências: modelo-3d/modelar-palmilha-blender
- Execução: sequencial
- Status: concluída (2026-12-17; GLB de 995 320 bytes, 32 748 triângulos, 25/25 testes e build verificados pelo orquestrador; prévias conferidas: calcanhar redondo, ponta afunilada para o dedão, concha visível, tecido sem faixas, colmeia sem riscos. Pontos conhecidos: o fundo do calcanhar acompanha a concha e parece uma tigela em close baixo; trama do tecido pouco visível de longe; as três âncoras estão no mesmo ponto da borda e os rótulos ficam empilhados, o que fica para ajustes/prototipo-vista-explodida)

#### detalhar-acabamento-palmilha — Acabamento de produto e materiais de estúdio no modelo
- Origem: pedido do usuário (roteiro 3D aprovado em 2026-12-17: "Aprovado")
- Descrição: em `modelo/palmilha.py`, acrescentar o acabamento de D-04: costura na borda da cobertura, perfuração de ventilação no tecido, poros na EVA, colmeia com profundidade lida de perto, logotipo "Plantea" gravado no calcanhar; espalhar as três âncoras em pontos diferentes da borda (hoje coincidem e os rótulos ficam empilhados); regerar o GLB e as prévias, incluindo closes de cada material.
- Rastreável a: agent_context/CHANGELOG.md, entrada "Roteiro 3D da página inteira"; SDD D-04, Contratos § Modelo GLB, Critério F2
- Classificação: { complexidade: moderada, risco: baixo } — mesmo contrato do GLB, mais textura e detalhe
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run modelo`, `npm run test:unidade` (com teste novo: as três âncoras ficam a pelo menos 30 mm uma da outra no plano) e `npm run build` passam; GLB até 1,5 MB e 60 mil triângulos; prévias de close de cada material conferidas pelo orquestrador (costura, furos, poros, colmeia e logotipo legíveis).
- Dependências: modelo-3d/refinar-forma-palmilha
- Execução: sequencial
- Status: concluída (2026-12-17; GLB de 1 396 KB, 38 832 triângulos, 26/26 testes e build verificados pelo orquestrador; closes conferidos: colmeia com profundidade, costura em geometria, furos de ventilação, poros da EVA e logotipo gravado. Pontos conhecidos: trama do tecido sem fios nítidos fora da área do logotipo; sobram ~100 KB até o limite de 1,5 MB, então textura nova exige compressão)

#### variacoes-uso-palmilha — Formas da palmilha para cada uso (personalização)
- Origem: pedido do usuário (estrutura de seções aprovada em 2026-12-17)
- Descrição: em `modelo/palmilha.py`, gerar os alvos de deformação `uso_corrida` e `uso_trabalho` nas três malhas, conforme o contrato do GLB no SDD (a forma base é o dia a dia), e exportá-los no GLB; estender `testes/unidade/modelo-glb.test.mjs` para conferir os dois alvos nas três malhas, as espessuras de cada alvo e que as camadas não se atravessam; prévias de lado dos três usos com `modelo/render_previas.py`.
- Rastreável a: PRD Feature 16; SDD contrato do GLB, D-05 (Personalização), Critério F16
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run modelo` gera o GLB sem erro e dentro dos limites (≤60 mil triângulos, ≤1,5 MB); `npm run test:unidade` passa com os testes novos; prévias dos três usos conferidas pelo orquestrador (diferença visível no arco e na largura).
- Dependências: modelo-3d/detalhar-acabamento-palmilha
- Execução: sequencial (regera o GLB)
- Status: concluída (2026-12-17; GLB de 1 456 952 bytes, 26 328 triângulos, 74/74 testes de unidade, build e 15/15 testes do protótipo verificados pelo orquestrador; prévias de lado e 3/4 dos três usos conferidas: corrida com arco +5,5 mm e concha +4 mm, trabalho com antepé 12% mais largo e espuma mais grossa. Troca aceita pelo orquestrador: para caber em 1,5 MB a malha do miolo passou de 3,2 para 4,2 mm, sem facetado visível nas prévias; se aparecer facetado nos closes do site, o caminho é quantizar o GLB (KHR_mesh_quantization) e voltar a 3,2 mm. Alvos sem normais de morph)

#### gerar-renders — Script de renders e a primeira série de imagens
- Origem: planejada
- Descrição: criar a página interna de render (fora das entradas do build) e `scripts/renders.mjs` (`npm run renders`), que carrega o mesmo `public/modelos/palmilha.glb` no Chrome via Playwright e salva com sharp em `public/renders/`: topo; estágios da vista explodida (montada, aberta, cada camada); detalhe do arco; detalhe do calcanhar; vista de cima (base do mapa de apoio); todos em WebP nas larguras 480, 800 e 1200, mais `og.jpg` 1200×630. *(acrescentado em 2026-12-17)* Também: os três usos da personalização (vista de lado) e a vista de cima com as três zonas do mapa de apoio acesas, para o modo sem 3D.
- Rastreável a: SDD D-10; Critério F14
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run renders` termina sem erro e gera todos os arquivos da lista (o script falha se faltar algum); cada WebP de 1200 px tem até 150 KB; os renders de detalhe e a vista explodida são mostrados ao Luiz na tarefa conteudo/aprovacao-copy.
- Dependências: modelo-3d/variacoes-uso-palmilha, ajustes/revisao-design-lp
- Execução: sequencial (instala Playwright e sharp: lockfile)
- Status: concluída (2026-12-19; `npm run renders` com saída 0, 13 renders × 480/800/1200 em WebP + `og.jpg` 1200×630; maior WebP de 1200 px com 46 KB; build e 95/95 testes de unidade verificados pelo orquestrador; renders conferidos visualmente. Limitações aceitas: zonas do mapa de apoio realçadas por faixas no comprimento em `render/zonas.js` (sem separar lado medial e lateral) até existir o sombreador real; diferença entre os três usos é sutil, como a deformação do modelo; a og não traz o aviso de portfólio)

#### visualizador-3d — Cena, gesto, vista explodida e recuo para o modo sem 3D
- Origem: planejada
- Descrição: *(revista em 2026-12-17)* levar a experiência aprovada (`src/js/experiencia-3d.js`, `src/3d/cena/`, `amostras/experiencia-design.*`) para a página real e completar o roteiro de D-05 com as poses novas: personalização (botões de uso que mudam os pesos dos alvos de deformação, com inércia), mapa de apoio (zonas acesas no sombreador da cobertura, sincronizadas com o texto), especificações, perguntas frequentes (palmilha fora de cena e laço parado) e chamada final com o formulário. Carregamento do pedaço 3D por `import()` depois do `load` em tempo ocioso (D-07); D-08 revisto (modo sem 3D só sem WebGL ou com falha, com os renders; modo leve em aparelho lento, trazido de ajustes/manter-3d-sempre); movimento reduzido (D-09); laço parado fora da tela e com a aba escondida; contador `?quadros`. O gesto de arrastar de D-06 é decidido aqui (hoje há só a inclinação pelo cursor no topo) e registrado no SDD.
- Rastreável a: SDD D-05, D-06, D-07, D-08, D-09; Contratos § Módulo da cena e § Estados no `<html>`; Critérios F1, F3, Celular sem prender rolagem, Modo sem 3D, Movimento reduzido
- Classificação: { complexidade: complexa, risco: baixo } — toca três ou mais módulos do SDD (cena, comportamento, apresentação); resolve pontos de decisão arquitetural (D-05, D-06, D-08)
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run build && npm run preview`, e `npx playwright test testes/e2e/visualizador.spec.js` passa, verificando pela perspectiva do visitante: o pedaço do 3D só é requisitado depois do `load`; `html.com-3d` após o primeiro quadro; em 390 px com toque emulado, arrasto vertical sobre o canvas rola a página e arrasto horizontal gira sem rolar; abertura crescente em três posições ao rolar para baixo e decrescente ao voltar; com WebGL desligado, `html.sem-3d` e a sequência de renders visível; com `reducedMotion: 'reduce'`, vista aberta com rótulos sem rolar; console sem erro.
- Dependências: modelo-3d/variacoes-uso-palmilha, paginas/pagina-principal, ajustes/aprovacao-design-pagina
- Execução: sequencial
- Status: concluída (2026-12-19; build, `npm run test:visualizador` 12/12, página 11/11, unidade 108/108 e protótipo 21/21 rodados pelo orquestrador sobre a versão final; 59,7 a 60 fps por seção em 1440 e 390 com Intel Iris Xe (`shots/quadros-pagina-medicao.json`); pedaço 3D de 787 kB (217 kB gzip) carregado depois do `load`. Decisões no SDD (D-05, D-06) e no CHANGELOG: sem botões de zoom. Pontos para a revisão do design no CHANGELOG: enquadramento no celular entre seções longas, rótulos sobrepostos no close da cobertura, CLS não medido)

#### medidor-quadros — Comando de medição dos 60 fps
- Origem: planejada
- Descrição: `scripts/medir-quadros.mjs` (`npm run medir:quadros`) conforme D-14: Chrome com janela e GPU, celular 390×844 densidade 3, CPU 4× mais lenta, trechos topo (gesto horizontal simulado) e vista explodida (rolagem ida e volta), 2 s de aquecimento e 5 s de medição cada, mediana e percentil 95 dos intervalos de `requestAnimationFrame`, resultado em `shots/quadros-AAAA-MM-DD.json`, saída diferente de zero se reprovar ou se a página cair no modo sem 3D.
- Rastreável a: SDD D-14; Critério 60 fps
- Classificação: { complexidade: moderada, risco: medio } — uma medição errada dá aprovação com aparência de certa; o script precisa reprovar de propósito numa página com laço artificialmente lento (teste do próprio medidor)
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run medir:quadros` roda contra o build servido em `/plantea/` e imprime os dois trechos com mediana e p95; com `?lento` (atraso artificial no laço, só para teste) o comando sai com código diferente de zero.
- Dependências: modelo-3d/visualizador-3d
- Execução: sequencial
- Status: concluída (2026-12-19; `npm run medir:quadros` roda contra o build em `/plantea/` e imprime mediana e p95 dos dois trechos; com `-- --lento` sai com código 1 (20 fps); 118/118 testes de unidade; conferido pelo orquestrador em 3 execuções normais: topo sempre aprovado, vista explodida reprovada em 2 de 3 (p95 33 ms), problema real da página, que virou a tarefa ajustes/desempenho-vista-explodida. Modo leve aprova com aviso)

### Fase: conteudo

#### copy-paginas — Texto das três páginas
- Origem: planejada
- Descrição: com a skill `copywriting` (diagnóstico antes de escrever) e `.agents/product-marketing.md`, escrever em `agent_context/projeto/COPY.md`, por seção: topo (com o aviso de portfólio), camadas e rótulos, para quem é, mapa de apoio, como funciona, bloco do produto (especificações exatamente como aprovadas, marcadas como fictícias), perguntas frequentes (preço, "funciona?", "preciso de receita?" com a resposta neutra, escaneamento), chamada final, formulário (rótulos, aviso de dados, mensagens de erro), rodapé, obrigado, 404, título e meta descrição, e a descrição em texto do modelo 3D. *(acrescentado em 2026-12-17)* Seguir a ordem de seções aprovada (PRD, Fluxo de UX): faixa de aviso, topo, como funciona, personalização (o que muda em cada uso, sem promessa de resultado), por dentro (camadas e logotipo), mapa de apoio, para quem é (com a frase que acende palavra por palavra), especificações e garantia, perguntas frequentes, chamada final com formulário, rodapé. Os textos provisórios de `amostras/experiencia-design.html` servem de ponto de partida.
- Rastreável a: SDD § Critérios F1, F3–F12, F15, Nicho de saúde; Contratos § Formulário (mensagens)
- Classificação: { complexidade: moderada, risco: medio } — texto de saúde que escorrega para promessa parece certo e não é; checado contra a lista de expressões proibidas
- Classificação da mudança: cosmética
- Critério de "pronto": `COPY.md` completo para todas as seções listadas; nenhuma afirmação sem origem no briefing ou no PRD; nenhuma das expressões proibidas do SDD (`grep -inE "cur(a|ar)|tratar|eliminar a dor|aprovado por médicos|garantia de resultado|antes e depois|últimas unidades|depoimento" agent_context/projeto/COPY.md` sem achado fora de citação da própria regra); `[[PREENCHER]]` só onde faltou dado.
- Dependências: nenhuma
- Execução: paralelizável (só escreve `COPY.md`)
- Status: concluída (2026-12-19; COPY.md com as 16 seções na ordem aprovada, origem declarada em cada uma, busca de expressões proibidas sem achado e nenhum [[PREENCHER]], conferidos pelo orquestrador; especificações idênticas ao PRD F7. A skill copywriting não está instalada: escrito pelas regras da fábrica e pelo product-marketing.md)

#### revisao-copy — Revisão do texto
- Origem: planejada
- Descrição: revisar todo o `COPY.md` com a skill `copy-editing`.
- Rastreável a: SDD § Critérios (Nicho de saúde); fábrica 04a
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": lista de mudanças registrada no fim do `COPY.md`; a busca de expressões proibidas da tarefa anterior continua sem achado.
- Dependências: conteudo/copy-paginas
- Execução: sequencial
- Status: concluída (2026-12-19; 19 mudanças listadas no fim do COPY.md, busca de expressões proibidas sem achado. A skill copy-editing não está instalada: revisão de editor feita pelo orquestrador)

#### aprovacao-copy — Aprovação do texto e dos renders pelo Luiz
- Origem: planejada
- Descrição: apresentar ao Luiz a copy revisada e os renders (detalhes do arco e do calcanhar, vista explodida). É a única tarefa que espera resposta.
- Rastreável a: PRD § Premissas (Conteúdo: textos aprovados antes do visual); SDD § Riscos (relevo artificial)
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": textual, porque é uma decisão do Luiz e não há comando aplicável: aprovação registrada no `COPY.md` com a data e os ajustes pedidos aplicados.
- Dependências: conteudo/revisao-copy, modelo-3d/gerar-renders
- Execução: sequencial
- Status: concluída (2026-12-19; Luiz: "aprovado, segue para a página principal", sobre o COPY.md e os renders de public/renders/)

### Fase: paginas

#### pagina-principal — Todas as seções da página, completa sem 3D
- Origem: planejada
- Descrição: com a `design-taste-frontend` e o texto aprovado do `COPY.md` sem mudar uma palavra, montar o `index.html` e os estilos: topo com a imagem estática do topo (`srcset`, `fetchpriority="high"`, dimensões) e o espaço do palco 3D; seção das camadas com a lista `<ol>` dos rótulos e a sequência de renders; para quem é com SVG próprio; mapa de apoio em SVG com três zonas; como funciona; bloco do produto; perguntas frequentes acessíveis por teclado; chamada final; marcação do formulário (`#pedido`, campos sem `name`, `action="%BASE%obrigado/"`, aviso antes do botão); rodapé com aviso e `%PORTFOLIO_URL%`. Todos os botões "Quero a minha" apontam para `#pedido`. *(acrescentado em 2026-12-17)* A página segue a ordem de seções aprovada e o visual de `amostras/experiencia-design.html` (direção E); o formulário fica dentro da chamada final; não há seção de manifesto. A amostra sai das entradas do build (`vite.config.js`) nesta tarefa.
- Rastreável a: SDD D-07 (imagem), D-11, D-12 (marcação); Contratos § Formulário, § Rótulos; Critérios F1, F4–F9, F12, F14, Ação única
- Classificação: { complexidade: complexa, risco: baixo } — primeira tarefa da fase (estabelece o padrão das outras páginas)
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run build`; `node <taste>/scripts/consistency.mjs dist/index.html --widths 1440,1024,820,768,390 --page product --category "palmilha sob medida impressa em 3D" --primary "Quero a minha"` sem FAIL; `node <taste>/scripts/copy-lint.mjs dist/index.html --kind product` sem erro; no navegador a 390×844, `h1`, botão e aviso de portfólio visíveis sem rolar.
- Dependências: fundacao/armar-portao-visual, conteudo/aprovacao-copy, modelo-3d/gerar-renders
- Execução: sequencial
- Status: concluída (2026-12-19; build sem marcador sobrando, busca de expressões proibidas sem achado, `npm run test:pagina` 11/11 (inclui faixa de aviso, h1, botão e nota de portfólio dentro da primeira tela a 390×844), unidade 95/95 e protótipo 21/21, verificados pelo orquestrador; capturas de 1440 e 390 conferidas. Portões `consistency.mjs` e `copy-lint.mjs` NÃO verificados: a skill `design-taste-frontend` não está nesta máquina. Herdam desta tarefa: formulario-demonstracao precisa garantir por JS a escolha única e obrigatória do uso (rádios sem `name` não se excluem; o contrato pode ser revisto); visualizador-3d precisa dar pose às cenas novas `personalizacao`, `mapa-de-apoio`, `especificacoes` e `perguntas` e decidir o `data-etapa` `imprime` do terceiro passo, hoje "Chega pelo correio"; a classe `secao--escura` da amostra virou `secao--roxa` na página; pagina-obrigado-e-404 precisa trocar os títulos para o padrão das seções 13 e 14 do COPY.md)

#### formulario-demonstracao — Validação e envio que não envia nada
- Origem: planejada
- Descrição: `src/js/formulario.js` com `validarPedido()` pura (contrato do SDD), `novalidate` quando o JS roda, mensagens em texto ligadas por `aria-describedby`, foco no primeiro erro, e `location.assign` para `obrigado/` no envio válido; testes de unidade da validação.
- Rastreável a: SDD D-12; Contratos § Formulário; Critério F10
- Classificação: { complexidade: moderada, risco: medio } — vazamento de dado teria aparência de formulário funcionando; verificado por monitoramento de rede
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run test:unidade` passa com casos de cada regra do contrato; `npx playwright test testes/e2e/formulario.spec.js` passa pela perspectiva do visitante: envio vazio mostra os quatro erros em texto e não navega; e-mail inválido mostra o erro do e-mail; envio válido abre `/plantea/obrigado/` sem `?` na URL e sem nenhuma requisição além de arquivos do próprio site; com JavaScript desligado, envio válido chega a `/plantea/obrigado/` sem dado na URL.
- Dependências: paginas/pagina-principal, ajustes/aprovacao-design-pagina
- Execução: sequencial (toca `index.html` e instala `@playwright/test` se ainda não estiver)
- Status: concluída (2026-12-19; build, unidade 152/152, `npm run test:formulario` 7/7 (envio vazio com os quatro erros e foco, e-mail inválido, escolha única do uso, envio válido sem `?` e só requisições GET do próprio site, sem JS chega a `obrigado/` sem dado), página 11/11 e visualizador 12/12 rodados pelo orquestrador; nenhuma API de rede ou armazenamento no código; cor de erro `#a0153a` com contraste de cerca de 7,3:1 sobre a névoa. Decisão dos rádios no SDD: sem JS o uso é opcional. Não conferido com o 3D ativo)

#### pagina-obrigado-e-404 — Página de obrigado e página 404
- Origem: planejada
- Descrição: `obrigado/index.html` (confirmação, aviso de fictício, link de volta) e `404.html` (mesmo visual, links e arquivos absolutos com `/plantea/`), ambas com `noindex`.
- Rastreável a: SDD D-02 (404), D-16 (`noindex`); Critérios F11, F15
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run build && npm run preview`; `consistency.mjs` sem FAIL nas duas páginas em 1440 e 390; abrir `http://localhost:4173/plantea/nao-existe` mostra a 404 com estilos e o link leva a `/plantea/`.
- Dependências: paginas/pagina-principal, ajustes/aprovacao-design-pagina
- Execução: paralelizável (com paginas/formulario-demonstracao: arquivos disjuntos; nenhuma das duas instala dependência se `@playwright/test` já estiver no lockfile; se não estiver, sequencial)
- Status: concluída (2026-12-19; build e `npm run test:secundarias` 9/9 rodados pelo orquestrador: obrigado com h1, aviso, link para `/plantea/` e `noindex`; 404 servida em `/plantea/nao-existe` e em caminho fundo com estilos carregados, por um servidor estático que imita o GitHub Pages (o `vite preview` responde como SPA); capturas de 1440 e 390 conferidas. `consistency.mjs` NÃO verificado: skill ausente)

### Fase: seo

#### metadados-e-schema — Título, descrição, Open Graph e Organization
- Origem: planejada
- Descrição: em `index.html`, `<title>`, meta descrição, Open Graph com `og.jpg` em endereço absoluto (`%SITE_URL%renders/og.jpg`), `og:type`, e JSON-LD `Organization` (nome, `url`, `logo`, `description` dizendo que é marca fictícia de portfólio), com a skill `schema`; sem `Product`, `Offer` nem `FAQPage`.
- Rastreável a: SDD D-16; Critério SEO
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": no `dist/index.html` existem título, meta descrição, `og:title`, `og:description`, `og:image` absoluto e `lang="pt-BR"`; o JSON-LD faz `JSON.parse` sem erro, tem `@type: Organization` e nenhum `Product`/`Offer` (`grep -c '"Product"\|"Offer"' dist/index.html` = 0).
- Dependências: paginas/pagina-principal, ajustes/aprovacao-design-pagina
- Execução: paralelizável (colisão superficial esperada) (com paginas/formulario-demonstracao e paginas/pagina-obrigado-e-404: só acrescenta no `<head>` do `index.html`)
- Status: concluída (2026-12-19; no `dist/index.html`: título, descrição, Open Graph com `og:image` absoluto em https://luizisss.github.io/plantea/, `twitter:card`, `lang=pt-BR`, JSON-LD `Organization` que passa no `JSON.parse`, zero `Product`/`Offer`/`FAQPage`; `test:pagina` 13/13 e unidade 155/155 rodados pelo orquestrador. A skill `schema` não está instalada. O `logo` aponta para o SVG da marca; alguns leitores preferem PNG)

### Fase: qualidade

Cada tarefa grava o relatório em `agent_context/projeto/qa/`.

#### testes-ponta-a-ponta — Suíte completa do fluxo
- Origem: planejada
- Descrição: completar a suíte Playwright (`npm test`) contra o build servido em `/plantea/`, em Chromium, Firefox e WebKit: fluxo do topo ao obrigado em 390 e 1440; todos os botões levam a `#pedido`; varredura de todos os links e arquivos das três páginas sem 404; sem rolagem lateral em 390, 768, 1024 e 1440; console sem erro; `href` do portfólio igual ao de `site.config.js`; aviso de portfólio no topo, junto ao formulário e no rodapé; 3D bloqueado com a página completa; nenhum `%…%` no `dist/`.
- Rastreável a: SDD D-17; Critérios F10–F12, F15, Ação única, Modo sem 3D, Compatibilidade, Caminho base
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run build && npm test` passa nos três navegadores; relatório em `qa/ponta-a-ponta.md`.
- Dependências: modelo-3d/visualizador-3d, paginas/formulario-demonstracao, paginas/pagina-obrigado-e-404, seo/metadados-e-schema
- Execução: sequencial (instala os navegadores do Playwright)
- Status: concluída (2026-12-26; `npm run build && npm test` aprovado nos três navegadores, 49 testes em cada, com o arrasto por toque pulado em Firefox e WebKit; relatório em `qa/ponta-a-ponta.md`. Em computador novo, rodar `npx playwright-core install firefox webkit` antes)

#### portao-acessibilidade — WCAG 2.2 AA nos pontos essenciais
- Origem: planejada
- Descrição: axe (via `@axe-core/playwright`) nas três páginas, mais conferência de teclado (foco visível, visualizador, botões de zoom, FAQ, formulário), um `h1`, títulos em ordem, descrição em texto do canvas, rótulos das camadas em texto, com a skill `accessibility`.
- Rastreável a: SDD § Critério Acessibilidade; PRD § Acessibilidade
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npx playwright test testes/e2e/acessibilidade.spec.js` sem violação A ou AA; relatório `qa/acessibilidade.md` com a lista de teclado conferida.
- Dependências: qualidade/testes-ponta-a-ponta
- Execução: sequencial (instala `@axe-core/playwright`: lockfile)
- Status: concluída (2026-12-26; `npm run test:acessibilidade` 20/20, com `node --test` no lugar do `npx playwright test` do critério, como o resto da suíte; relatório em `qa/acessibilidade.md`)

#### portao-desempenho — Lighthouse e 60 fps
- Origem: planejada
- Descrição: `npm run lighthouse` (perfil celular, 3 rodadas, mediana) contra o build servido em `/plantea/`; `npm run medir:quadros`; pedir ao Luiz a conferência no celular dele com `?quadros`, com as skills `performance` e `core-web-vitals`.
- Rastreável a: SDD D-14, D-17; Critérios Desempenho e 60 fps
- Classificação: { complexidade: moderada, risco: medio } — números de laboratório podem passar e o celular real não; por isso a conferência em aparelho real entra no relatório
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run lighthouse` com performance ≥ 90, LCP ≤ 2,5 s, CLS ≤ 0,1, TBT ≤ 200 ms e a imagem estática do topo como elemento de LCP; `npm run medir:quadros` aprova os dois trechos; relatório `qa/desempenho.md` com os números e o resultado do celular do Luiz (ou a anotação de que ele não conferiu).
- Dependências: qualidade/testes-ponta-a-ponta, modelo-3d/medidor-quadros
- Execução: sequencial (instala Lighthouse: lockfile; ocupa a porta 4173)
- Status: concluída com exceção (2026-12-27; performance 92, LCP, CLS e os dois trechos de quadros aprovados. TBT de 307 ms, acima do limite de 200, aceito sob a delegação do Luiz. Em 2026-12-28 o TBT caiu para 136 ms, dentro do limite. Ver `qa/desempenho.md`)

#### portao-visual-copy-e-nicho — Visual, copy, nicho de saúde e SEO
- Origem: planejada
- Descrição: `consistency.mjs` nas três páginas e quatro larguras; copy na página idêntica ao `COPY.md` aprovado; `copy-lint.mjs`; checklist do nicho de saúde (`08-lgpd-e-nichos.md`) e busca das expressões proibidas no HTML final; conferência de SEO (metadados, OG ao colar o link, JSON-LD), com as skills `seo-audit` e `web-design-guidelines`.
- Rastreável a: SDD § Critérios Nicho de saúde, SEO, Compatibilidade; PRD § Regras do nicho
- Classificação: { complexidade: moderada, risco: medio } — afirmação de saúde indevida passa despercebida numa página bonita
- Classificação da mudança: comportamental
- Critério de "pronto": `consistency.mjs` sem FAIL em 1440, 1024, 768 e 390 nas três páginas; `copy-lint.mjs` sem erro; `grep -inE "cur(a|ar)|tratar|eliminar a dor|aprovado por médicos|garantia de resultado|antes e depois|últimas unidades|depoimento" dist/index.html dist/obrigado/index.html dist/404.html` sem achado; relatórios `qa/visual.md`, `qa/copy-e-nicho.md`, `qa/seo.md`.
- Dependências: qualidade/testes-ponta-a-ponta
- Execução: paralelizável (com qualidade/portao-acessibilidade: só leitura do `dist/` e relatórios próprios; usa porta própria do `consistency.mjs`)
- Status: concluída com exceção (2026-12-27; design e copy aprovados pelo Luiz, nicho e SEO aprovados. `consistency.mjs`, só no modo sem 3D e em 1440 e 390, e `copy-lint.mjs` terminam com FAIL de estilo que contrariam o que ele aprovou; o único defeito real foi corrigido. Ver `qa/visual.md` e `qa/copy-e-nicho.md`)

#### auditoria-dependencias — Dependências e segredos
- Origem: planejada
- Descrição: `npm audit` das dependências de produção e verificação de segredo no repositório, com as skills `dependencias-projeto` e `segredo-em-diff`.
- Rastreável a: SDD § Critério Manutenção
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm audit --omit=dev --audit-level=high` sai com código 0; nenhum segredo encontrado; relatório `qa/dependencias.md`.
- Dependências: qualidade/testes-ponta-a-ponta
- Execução: paralelizável (só leitura)
- Status: concluída (2026-12-26; relatório em `qa/dependencias.md`)

#### portao-final — Portão da design-taste-frontend
- Origem: planejada
- Descrição: rodar o portão visual final até passar (no máximo três rodadas; o que sobrar vai para o relatório com o motivo) e escrever o relatório final de qualidade.
- Rastreável a: SDD § Critérios de aceitação (todos); fábrica 06
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `node <taste>/scripts/gate.mjs dist/index.html` termina com `GATE: PASS`; `qa/RELATORIO.md` com o resultado de cada portão.
- Dependências: qualidade/portao-acessibilidade, qualidade/portao-desempenho, qualidade/portao-visual-copy-e-nicho, qualidade/auditoria-dependencias
- Execução: sequencial
- Status: concluída com exceção (2026-12-27; `gate.mjs` responde `GATE: OFF`, porque só avalia página começada pelo processo da própria skill, então `GATE: PASS` não é alcançável aqui. O que sobrou está em `qa/RELATORIO.md`, com o motivo)

### Fase: publicacao

#### workflow-pages — Publicação pelo GitHub Actions
- Origem: planejada
- Descrição: `.github/workflows/pages.yml` que, em push na `main`, roda `npm ci` e `npm run build` e publica `dist/` com as ações oficiais do GitHub Pages, com permissões mínimas (`contents: read`, `pages: write`, `id-token: write`). O Pages continua desligado.
- Rastreável a: SDD D-15
- Classificação: { complexidade: moderada, risco: alto } — pipeline de publicação: dispara o gate de alteração sensível, e o PR tem revisão obrigatória antes do merge
- Classificação da mudança: comportamental
- Critério de "pronto": `alteracao-sensivel` rodada sobre o diff e achados tratados; o workflow passa no `actionlint` (ou, sem ele, na validação de sintaxe do próprio GitHub ao abrir o PR); a execução no PR ou na `main` falha só na etapa de publicação, porque o Pages ainda está desligado, com build verde.
- Dependências: qualidade/portao-final
- Execução: sequencial
- Status: concluída (2026-12-27; PR #26, build verde no PR; `alteracao-sensivel` rodou em 2026-12-28: só aponta o arquivo como pipeline, sem outro achado; diff revisto à mão pelo orquestrador)

#### aprovacao-publicacao — "Pode publicar" do Luiz
- Origem: planejada
- Descrição: apresentar o relatório de qualidade e pedir a autorização para ativar o GitHub Pages.
- Rastreável a: PRD § Premissas (Hospedagem: ativação com aprovação do Luiz)
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": textual, porque é uma decisão do Luiz: "pode publicar" registrado no histórico da `FICHA.md` com a data.
- Dependências: publicacao/workflow-pages
- Execução: sequencial
- Status: concluída (2026-12-27; "Publica e eu testo.", por voz)

#### ativar-pages-e-conferir — Pages ligado e site conferido no ar
- Origem: planejada
- Descrição: ativar o GitHub Pages do repositório com origem no GitHub Actions (`gh api`), rodar o workflow e conferir o site publicado.
- Rastreável a: SDD D-15; Critérios Caminho base, SEO
- Classificação: { complexidade: moderada, risco: alto } — muda a configuração pública do repositório (pipeline); feito só depois da aprovação
- Classificação da mudança: comportamental
- Critério de "pronto": `https://luizisss.github.io/plantea/` abre com HTTPS; `npm test` com `BASE_URL=https://luizisss.github.io/plantea/` passa a varredura de links e o fluxo do formulário; `https://luizisss.github.io/plantea/nao-existe` mostra a 404 com estilos; a imagem do Open Graph aparece ao colar o link (conferência do Luiz).
- Dependências: publicacao/aprovacao-publicacao
- Execução: sequencial
- Status: concluída (2026-12-28; HTTPS, fluxo e links 8/8 e formulário 7/7 com `BASE_URL`, 404 com estilos; o Luiz contou na ligação que a imagem apareceu ao colar o link no WhatsApp e que não achou erro no celular)

### Fase: ajustes

#### aprovacao-identidade-visual — Luiz aprova cores, fonte e logotipo
- Origem: pedido do usuário
- Descrição: apresentar ao Luiz a identidade visual gerada em fundacao/identidade-visual (paleta, tipografia, logotipo, numa página de amostra ou captura) e aplicar os ajustes pedidos antes de qualquer página ser montada.
- Rastreável a: agent_context/CHANGELOG.md, entrada de 2026-12-16 "Luiz pede para aprovar o design"
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": textual, porque é uma decisão do Luiz: aprovação registrada no histórico da FICHA.md com a data e os ajustes aplicados.
- Dependências: fundacao/identidade-visual
- Execução: sequencial (fundacao/armar-portao-visual e paginas/pagina-principal esperam esta tarefa)
- Status: concluída (2026-12-17; cores e fontes da direção E aprovadas junto com o design; o logotipo é mostrado na aprovacao-design-pagina)

#### aprovacao-design-pagina — Luiz aprova a página montada
- Origem: pedido do usuário
- Descrição: depois de paginas/pagina-principal, enviar ao Luiz capturas da página em 390 e 1440 px (e o link local para abrir) e aplicar os ajustes pedidos antes de seguir para formulário, obrigado/404, SEO, 3D interativo e qualidade.
- Rastreável a: agent_context/CHANGELOG.md, entrada de 2026-12-16 "Luiz pede para aprovar o design"
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": textual, porque é uma decisão do Luiz: aprovação registrada no histórico da FICHA.md com a data e os ajustes aplicados (ajustes de layout viram tarefas de origem pedido do usuário nesta fase).
- Dependências: paginas/pagina-principal
- Execução: sequencial (paginas/formulario-demonstracao, paginas/pagina-obrigado-e-404, seo/metadados-e-schema e modelo-3d/visualizador-3d esperam esta tarefa)
- Status: concluída (2026-12-27; design, copy e celular aprovados pelo Luiz. Ajustes pedidos e aplicados: tela de carregamento e 3D mais nítido)

#### prototipo-vista-explodida — Protótipo da experiência 3D da página inteira
- Origem: pedido do usuário (roteiro aprovado em 2026-12-17)
- Descrição: página de protótipo fora do build (`amostras/experiencia.html`) com visual simples e neutro e seções com texto provisório, seguindo o roteiro de D-05: canvas fixo atrás da página; palmilha que acompanha as seções; topo com inclinação pelo cursor; escaneamento (nuvem de pontos → material); vista explodida presa com closes e rótulos presos às âncoras; texto que acende palavra por palavra; close gigante da colmeia; rodapé. Luz de estúdio (`RoomEnvironment`), inércia `alvo`/`atual`, Lenis no computador e toque nativo, movimento reduzido (D-09), modo sem 3D (D-08). Segue a skill `agent_context/skills/threejs-scroll`. Instala `gsap` e `lenis` no projeto.
- Rastreável a: agent_context/CHANGELOG.md, entrada "Roteiro 3D da página inteira"; SDD D-05, D-06, D-08, D-09, D-18, Critério F3
- Classificação: { complexidade: complexa, risco: médio } — resolve pontos de decisão arquitetural (D-05, D-18) e define a experiência central do site
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run build` continua passando; a página abre no servidor de desenvolvimento sem erro no console; teste automatizado da página confirma as poses do roteiro em posições conhecidas da rolagem na ida e na volta, em 1440 e 390 px, e que em 390 px com toque emulado a rolagem é nativa; capturas de cada seção em `shots/`; o Luiz vê o protótipo rodando no navegador e aprova o movimento antes da revisão do design.
- Dependências: modelo-3d/detalhar-acabamento-palmilha
- Execução: sequencial (instala gsap e lenis: lockfile)
- Status: concluída (2026-12-17; build, 45/45 testes de unidade e 7/7 testes do protótipo verificados pelo orquestrador; capturas conferidas. O Luiz aprovou o movimento: "O movimento e o 3D estão ótimos, apenas senti o site um pouco travado". A lentidão e os pontos fracos apontados vão para ajustes/design-sobre-experiencia-3d)

#### design-sobre-experiencia-3d — Direção E aplicada sobre a experiência 3D, com as correções do protótipo
- Origem: pedido do usuário (2026-12-17: "precisamos aplicar o design agora em cima para ver como ficará e você corrigir os pontos restantes que mencionou")
- Descrição: nova amostra fora do build (`amostras/experiencia-design.html`) que reaproveita a experiência 3D aprovada (mesmos módulos de `src/3d/cena/` e `src/js/`) com o visual da direção E (Anton + uma palavra em Fraunces itálico; roxo #2A1650, névoa #F7F5FB, coral #FF6A3D, verde #1F4D3A; trazida da branch `prototipo/visual`, fontes locais) e textos provisórios das seções do PRD. Correções: (1) desempenho: menos trabalho por quadro (densidade, nuvem de pontos, sombra, rótulos) para a rolagem não travar; (2) contraste da cobertura branca no fundo da direção E; (3) close da EVA com relevo visível; (4) nuvem de pontos com brilho, tamanho variado e pontos que se juntam ao material; (5) brilho na linha de luz do escaneamento só se couber no orçamento de quadros; (6) close do logotipo gravado dentro da vista explodida; (7) recuo para o modo sem 3D quando a média fica abaixo de 40 fps (D-08 item 5).
- Rastreável a: agent_context/CHANGELOG.md, entrada "Protótipo da experiência 3D aprovado"; SDD D-05, D-08, D-14
- Classificação: { complexidade: complexa, risco: médio } — junta identidade visual e cena 3D e mexe no desempenho
- Classificação da mudança: visual e comportamental
- Critério de "pronto": `npm run build` passa; testes de unidade e do protótipo passam (os da amostra nova inclusos); capturas de cada seção em 1440 e 390 px conferidas pelo orquestrador; quadros por segundo medidos antes e depois nesta máquina, sem piora; o Luiz vê a amostra rodando e aprova (ou pede ajustes) na tarefa revisao-design-lp.
- Dependências: ajustes/prototipo-vista-explodida
- Execução: sequencial
- Status: concluída (2026-12-17; build, 54/54 testes de unidade e 15/15 testes das amostras verificados pelo orquestrador; capturas conferidas em 1440 e 390 px; fps medidos antes e depois, sem piora. O Luiz viu a amostra, mostrou ao amigo por um link temporário do ngrok e aprovou: "o design está aprovado". Observação: `amostras/experiencia-design.html` entrou no build com noindex; sai do build antes da publicação ou é substituída pela página real)

#### manter-3d-sempre — O 3D fica sempre, com modo leve para aparelho lento
- Origem: pedido do usuário (2026-12-17: "mantém o 3D sempre, no máximo alguma alternativa mais leve no site em geral para computadores lentos")
- Descrição: trocar o recuo para o modo sem 3D (D-08 antigo, itens 2, 3 e 5) pelo modo leve de D-08 revisto: `src/js/suporte-3d.js` só devolve motivo para ficar sem 3D quando não há WebGL; economia de dados e pouca memória passam a pedir o início no modo leve; `aoQuadrosBaixos` aplica degraus (densidade mínima → menos pontos ou transição simples no escaneamento → sem sombra e sem brilho aditivo → efeitos da página mais simples), sem descartar o renderizador e sem aviso; classe `3d-leve` no `<html>`; `?3d=sempre` e o aviso de recuo saem da amostra; testes de ponta a ponta do protótipo e da amostra atualizados (o teste "abaixo do mínimo de quadros, sai do 3D" passa a conferir que o 3D fica e o modo leve entra).
- Rastreável a: SDD D-08 (revisto), Contratos § Módulo da experiência 3D e § Estados no `<html>`, Critérios Modo sem 3D e Modo leve; PRD Fluxo de UX ("Aparelho lento")
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run build` sem erro; `npm run test:unidade` e `npm run test:prototipo` passam, incluindo os testes novos do critério Modo leve (com `?teste&quadros-minimos=999` o canvas segue desenhando, `<html>` tem `3d-leve` e não `sem-3d`; com `saveData`/`deviceMemory` simulados começa em `3d-leve` com 3D) e o de Modo sem 3D (WebGL desligado continua em `sem-3d`); medição de quadros por seção (`npm run quadros:prototipo`) sem piora no modo normal.
- Dependências: ajustes/design-sobre-experiencia-3d
- Execução: sequencial (mesmos módulos e porta de teste do protótipo; depois de modelo-3d/variacoes-uso-palmilha)
- Status: concluída (2026-12-19; build, 83/83 testes de unidade e 21/21 testes do protótipo e da amostra verificados pelo orquestrador; quadros por seção do protótipo sem piora, 60 fps em 1440 e 390 px com GPU Intel Iris Xe. Contrato com `comecarLeve`, `aoDegrauLeve` e `degrausLeves` registrado no SDD. Pontos conhecidos: o degrau 3 recompila os materiais dos pontos e da linha (engasgo único, não medido); o brilho em mistura normal no fundo roxo ainda não foi visto pelo Luiz; não testado numa GPU lenta de verdade, só com `?quadros-minimos=999` e `saveData`/`deviceMemory` simulados)

#### revisao-design-lp — Luiz decide a estrutura das seções e o replanejamento das fases seguintes
- Origem: pedido do usuário
- Descrição: a direção visual (direção E) e a experiência 3D já estão aprovadas (2026-12-17, ver ajustes/design-sobre-experiencia-3d). Falta decidir com o Luiz a estrutura final das seções (incluindo a seção "personalização" sugerida pelo amigo) e como a página real reaproveita a amostra aprovada; o resultado revisa as tarefas das fases fundacao (identidade-visual), conteudo, paginas, seo e qualidade, com PRD/SDD/PLAN atualizados e registrados no CHANGELOG.
- Rastreável a: agent_context/CHANGELOG.md, entrada "Recomendações do desenvolvedor amigo"
- Classificação: { complexidade: mecanica, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": textual, porque é uma decisão do Luiz: decisões registradas no histórico da FICHA.md e no CHANGELOG, e PRD/SDD/PLAN atualizados.
- Dependências: ajustes/design-sobre-experiencia-3d
- Execução: sequencial
- Status: concluída (2026-12-17; estrutura de seções aprovada pelo Luiz: "Aprovado, pode seguir com essa estrutura". PRD features 3, 5, 6, 9 e a nova 16 (personalização), SDD D-05, contrato do GLB e critérios F5, F9, F16 atualizados; tarefas seguintes replanejadas)

#### desempenho-vista-explodida — Quadros perdidos na vista explodida em celular lento
- Origem: correção (descoberta pelo `npm run medir:quadros` em 2026-12-19)
- Descrição: no celular simulado (390×844, densidade 3, CPU 4× mais lenta, Intel Iris Xe), a rolagem pela seção das camadas mantém mediana de 59,9 fps, mas o p95 dos intervalos fica em 33 ms em 2 de 3 execuções (cerca de 6% de quadros perdidos), sem o modo leve entrar. O topo passa sempre (p95 ≈ 17 ms). Achar a causa (perfil de desempenho do Chrome durante a rolagem: trabalho de JS por quadro, troca de material ou de visibilidade das camadas, recálculo de layout dos rótulos, `ScrollTrigger`/Lenis) e corrigir sem tirar o que foi aprovado na experiência.
- Rastreável a: SDD D-14, Critério 60 fps
- Classificação: { complexidade: moderada, risco: medio }
- Classificação da mudança: comportamental
- Critério de "pronto": `npm run medir:quadros` aprovado em 3 execuções seguidas, sem degrau do modo leve aplicado; `npm run test:visualizador` e `npm run test:unidade` passam.
- Dependências: modelo-3d/medidor-quadros
- Execução: sequencial (mesmos módulos da cena)
- Status: concluída (2026-12-21, sem mudança de código; a causa era carga externa na máquina durante a medição, não a página. Com a máquina em repouso, `npm run medir:quadros` foi aprovado em 3 execuções seguidas conferidas pelo orquestrador, com p95 de 16,8 a 16,9 ms nos dois trechos, densidade 1,50 e nenhum degrau do modo leve; 155/155 de unidade, 12/12 do visualizador e 13/13 da página. Evidência do diagnóstico no CHANGELOG)

Aberta: outras correções e pedidos do Luiz descobertos durante a construção entram aqui. Correções e pedidos do Luiz descobertos durante a construção entram aqui, com a origem `correção` ou `pedido do usuário` e a entrada correspondente em `agent_context/CHANGELOG.md`.

### Fase: documentacao

#### escrever-documentacao-tecnica — Documentação técnica do projeto
- Origem: planejada
- Descrição: passada única de `README.md` na raiz, escrito contra o estado real do projeto (agente `documentador`, skill `documentacao-tecnica`): objetivo e aviso de portfólio, stack, como rodar (`npm ci`, `dev`, `build`, `preview`, `test`, `renders`, `medir:quadros`, `lighthouse`), onde trocar o link do portfólio e o caminho base, e a publicação. Sem `/docs/RODAR_SEM_DOCKER.md` (projeto sem Docker).
- Rastreável a: SDD § Stack e Decisões técnicas; PRD § Objetivo, Critério Manutenção (build com um comando documentado no README) e decisão nativa
- Classificação: { complexidade: moderada, risco: baixo }
- Classificação da mudança: cosmética
- Critério de "pronto": README dentro do teto fixo da skill `documentacao-tecnica` (objetivo, stack, como rodar, saiba mais), e todo comando documentado confirmado no projeto real (`npm ci && npm run build` a partir de um clone limpo).
- Dependências: todas as tarefas de todas as outras fases
- Execução: sequencial
- Status: concluída — README escrito em 2026-12-28, antes da última conferência do Luiz em ativar-pages-e-conferir, que não muda nada nele. Clone limpo: `npm ci`, `build`, `dev`, `preview` e 160/160 testes de unidade.

### Fase: painel (em andamento; código em `apps/plantea` do repositório do painel)

Rastreável a: PRD § Segunda fase; SDD D-19 a D-24. Construção: PR #1 do repositório `painel-admin-universal`.

1. **aprovacao-painel** — Luiz aprova escopo, lugar do código (D-19) e custo. **Concluída** em 2026-12-29.
2. **app-astro** — `apps/plantea` com a página atual em Astro e os textos originais. **Concluída** em 2026-12-29: suíte 51 de 51 no Chromium, 50 e 1 pulado no Firefox e no WebKit, acessibilidade 21 de 21, quadros a 59,9 fps. Lighthouse oscilou na máquina (performance 83 a 95, TBT 189 a 593 ms), assim como o site atual medido em seguida (71 a 88, 415 a 1582 ms): sem piora, mas a meta de TBT não foi confirmada.
3. **configuracao-do-painel** — `painel.config.ts` com seções, campos e limites; página lendo o conteúdo publicado com reserva. **Concluída** em 2026-12-29: teste do painel 9 de 9.
4. **seguranca-do-painel** — `/admin` sem indexação e com login obrigatório, API sem sessão responde 401, segredos só no Worker e fora do Git, texto do painel escapado. **Conferido** em 2026-12-29. Falta a revisão de segurança independente do app, antes da troca do endereço.
5. **publicacao-de-teste** — Worker `plantea-painel`, bucket `plantea-arquivos` e projeto `plantea` no Neon. **No ar** desde 2026-12-29, com os mesmos testes aprovados na web, backup antes e conteúdo restaurado. Falta o Luiz editar um texto e ver no ar.
6. **troca-do-endereco** — com o "pode publicar" do Luiz, a versão nova assume o endereço atual. Pronto: testes no ar aprovados e caminho de volta conferido.

## Ordem de execução

*(replanejada em 2026-12-17, depois do design e da estrutura de seções aprovados)*

```
concluídas: fundacao/estrutura-projeto, modelo-3d/modelar-palmilha-blender, refinar-forma-palmilha, detalhar-acabamento-palmilha,
            ajustes/prototipo-vista-explodida, ajustes/design-sobre-experiencia-3d, ajustes/revisao-design-lp, ajustes/aprovacao-identidade-visual
  → fundacao/identidade-visual (direção E na base do site) → fundacao/armar-portao-visual
  → modelo-3d/variacoes-uso-palmilha → ajustes/manter-3d-sempre → modelo-3d/gerar-renders
  → conteudo/copy-paginas → conteudo/revisao-copy → conteudo/aprovacao-copy      (espera o Luiz: texto e renders)
  → paginas/pagina-principal → ajustes/aprovacao-design-pagina                     (espera o Luiz: página montada)
  → modelo-3d/visualizador-3d → modelo-3d/medidor-quadros
  → paginas/formulario-demonstracao, paginas/pagina-obrigado-e-404, seo/metadados-e-schema
  → qualidade/* → publicacao/* (Pages só com o "pode publicar") → documentacao/escrever-documentacao-tecnica
```

Na prática, tarefas que instalam dependência (lockfile) ou que sobem o servidor de teste na mesma porta rodam uma de cada vez, mesmo onde o diagrama mostra ramos paralelos. O plano não tem a fase `entrega` da fábrica (manual do cliente, vídeo, revisão pós-lançamento): o SDD não pede, porque o projeto é de portfólio e o mantenedor é o próprio Luiz.
