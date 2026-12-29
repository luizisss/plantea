# SDD — LP Ortopedia (marca fictícia "Plantea")

> Derivado de `agent_context/PRD.md` (aprovado em 2026-12-16, com ajustes). Cada decisão cita a linha do PRD que a motiva.
> **Status: aprovado pelo Luiz em 2026-12-16, sem ajustes. Revisado em 2026-12-16** (recomendações do desenvolvedor amigo; ver `agent_context/CHANGELOG.md`): modelo no Blender (D-04), GSAP ScrollTrigger (D-05), renders a partir do GLB (D-10), Lenis (D-18). As decisões de página serão revistas depois do modelo 3D.

## Linguagem ubíqua

| Termo | Definição |
|---|---|
| Palmilha | O produto fictício Plantea: palmilha sob medida, feita a partir do escaneamento do pé pelo celular, modelada e impressa em 3D. |
| Camada | Uma das três partes do modelo, de baixo para cima: **base** (TPU impresso em 3D, com arco e concha do calcanhar), **amortecimento** (espuma de EVA) e **cobertura** (tecido respirável). No código: `base`, `amortecimento`, `cobertura`. |
| Relevo | A forma real da palmilha: **arco plantar** (elevação do lado de dentro, no meio do pé), **concha do calcanhar** (borda levantada em volta do calcanhar) e **espessura variável** (3 mm na frente, 6 mm no calcanhar). |
| Modelo | A palmilha em 3D criada por script Python no Blender e exportada em GLB (`public/modelos/palmilha.glb`), com as três camadas como malhas independentes. Uma só fonte para o 3D interativo e para os renders. |
| Visualizador | O 3D interativo do topo: girar e aproximar o modelo. |
| Vista explodida | A sequência da rolagem em que a palmilha se desmonta, para em cada camada com o seu rótulo e volta a se montar. Controlada pelo **progresso** da história (0 a 1) que o GSAP ScrollTrigger deriva da rolagem; a **abertura** (0 fechada, 1 aberta) é um dos estados da linha do tempo. |
| Rótulo | O nome e o papel de uma camada, mostrado junto dela na vista explodida e também presente como texto comum na página. |
| Render | Imagem estática (WebP) do modelo, gerada por script a partir do mesmo código do modelo. Não há fotos de banco. |
| Imagem estática do topo | O render que abre a página no topo; é o LCP e o substituto do 3D quando ele não roda. |
| Modo sem 3D | Estado da página quando não há WebGL ou o 3D falha ao carregar: ficam os renders e os rótulos em texto. |
| Modo leve | Estado do 3D num aparelho lento: a palmilha e a coreografia continuam, com menos densidade de pixels, menos pontos, sem sombra e brilho e com efeitos da página mais simples. |
| Movimento reduzido | Preferência `prefers-reduced-motion: reduce` do sistema: sem animação contínua, vista explodida já aberta. |
| Mapa de apoio | Desenho do pé visto de cima com as três zonas onde a palmilha dá apoio: **arco**, **calcanhar** e **antepé**. Nunca é mapa de dor. |
| Pedido de demonstração | O envio do formulário: valida no navegador e leva à página de obrigado, sem enviar nem guardar dado. |
| Aviso de portfólio | O texto que diz que marca e produto são fictícios. Aparece em três lugares: topo, junto ao formulário e rodapé. |
| Caminho base | `/plantea/`, o prefixo de todos os links e arquivos do site. |

## Porte do projeto

**Pequeno.** Sinal do PRD: é uma landing page de uma página só, mais página de obrigado e 404 (Features 1–15), sem integração externa (o formulário não envia nada, "Fora de escopo"), sem painel, sem dados, custo R$ 0 e mantida só pelo Luiz. A tabela de porte da fábrica classifica landing page como Pequeno. A complexidade real está concentrada num único ponto, o 3D, e isso é tratado como risco técnico (abaixo), não como motivo para subir o porte.

## Camadas e padrão arquitetural

**Stack** (só a versão major; a exata fica no `package-lock.json`):
- HTML, CSS e JavaScript (módulos ES), sem framework de interface.
- **three.js** (0.x, série atual) para carregar o GLB (`GLTFLoader`) e o visualizador.
- **GSAP 3** com **ScrollTrigger** (licença padrão gratuita da GSAP, inclusive uso comercial) para a linha do tempo da vista explodida ligada à rolagem.
- **Lenis 1** (MIT) para a rolagem suave no computador, ligado ao relógio do GSAP.
- **Blender 4.5 LTS** (gratuito, só no desenvolvimento) para gerar o modelo por script Python (`modelo/palmilha.py`, rodado em modo sem janela) e exportar o GLB.
- **Vite 8** para servidor de desenvolvimento e build estático de várias páginas, com `base: '/plantea/'`.
- Ferramentas de desenvolvimento (nunca vão para o site publicado): **Playwright** (testes de ponta a ponta, geração dos renders e medição de quadros), **sharp** (conversão dos renders para WebP), **Lighthouse** (medição de desempenho).
- Node.js 22 ou mais (a máquina tem 24).

**Padrão: MVC leve, em camadas lógicas (layers) num só processo, o navegador.** Justificativa: porte Pequeno e um só consumidor (o visitante), como manda a regra de proporcionalidade. Não há tiers: tudo é arquivo estático servido pelo Cloudflare.

| Camada | O que faz | Pasta |
|---|---|---|
| Apresentação (visão) | HTML semântico das três páginas, CSS, SVGs do logotipo, do mapa de apoio e das ilustrações. Todo o conteúdo e os rótulos estão no HTML: a página é completa sem JavaScript e sem 3D. | `index.html`, `obrigado/index.html`, `404.html`, `src/estilos/`, `public/` |
| Comportamento (controladores) | Liga a página ao estado: escolhe entre 3D e modo sem 3D, transforma a rolagem em abertura, trata o gesto no visualizador, valida o formulário, revela seções. Sem regra de negócio além da validação do formulário. | `src/js/` |
| Cena 3D (visão 3D) | Renderizador, câmera, luzes, laço de quadros, projeção dos rótulos sobre o canvas, medição de quadros. | `src/3d/cena/` |
| Modelo | Script Python do Blender que gera as três camadas a partir dos parâmetros da palmilha (comprimento, largura, espessuras, arco, concha) e exporta `public/modelos/palmilha.glb`; no site, `src/3d/modelo/` só carrega o GLB e expõe as camadas e as âncoras. Não conhece DOM, câmera nem rolagem. | `modelo/`, `public/modelos/`, `src/3d/modelo/` |
| Configuração | Valores do site num único arquivo: caminho base, link do portfólio, título, descrição. | `site.config.js` |

**Regra de dependência:** cada camada só importa as de baixo (Apresentação ← Comportamento ← Cena 3D ← Modelo; Configuração pode ser lida por todas e pelo build). O Modelo nunca importa a Cena nem o DOM, o que permite ao script de renders usar exatamente o mesmo modelo. Isolamento **flexível**: o Comportamento pode chamar o Modelo direto (por exemplo, para os pontos de ancoragem dos rótulos). É a mesma regra do DIP da skill `clean-code`.

**Estrutura de arquivos prevista:**

```
index.html                 topo, camadas, para quem é, mapa, como funciona, produto, FAQ, chamada, formulário, rodapé
obrigado/index.html        página de obrigado
404.html                   página 404 (links absolutos com /plantea/)
site.config.js             caminho base, link do portfólio, título, descrição
vite.config.js             base, entradas HTML, plugin que injeta site.config.js no HTML
src/estilos/               tokens, base, seções
src/js/                    pagina-principal.js, pagina-principal-3d.js, pagina-secundaria.js, formulario.js, carregar-3d.js, rolagem.js
src/3d/modelo/             parametros.js, contorno.js, superficie.js, camadas.js
src/3d/cena/               visualizador.js, controles.js, rotulos.js, quadros.js
public/renders/            WebP gerados por script (versionados no repositório)
public/fontes/             fonte local (woff2)
scripts/renders.mjs        gera os renders a partir do modelo
scripts/medir-quadros.mjs  medição dos 60 fps
testes/                    testes Playwright de ponta a ponta
.github/workflows/         testes e build em todo PR
```

Um só ponto de entrada: o site é uma aplicação só, então a declaração de entrada única para várias aplicações não se aplica.

## Diagrama de arquitetura

Dispensado: porte Pequeno, site sem painel e sem serviço externo em tempo de execução. A tabela de camadas acima já mostra tudo o que um diagrama de contexto mostraria (visitante → Cloudflare → arquivos estáticos).

## Decisões técnicas e trade-offs

**D-01 — HTML, CSS e JS estáticos com Vite, sem framework de interface.**
Escolhido: Vite com várias entradas HTML (`index.html`, `obrigado/index.html`, `404.html`). Alternativas: HTML puro sem build, a partir do `starter.html` da `design-taste-frontend` (o padrão da fábrica para página única); Astro. Por quê: o PRD exige "build reproduzível com um comando" e o three.js precisa ser empacotado e dividido (o 3D entra depois, num pedaço separado; Feature 1, Requerimento de desempenho). HTML puro obrigaria a carregar o three.js inteiro de uma CDN ou copiar arquivos à mão. Astro traria componentes que três páginas não justificam. Custo: uma dependência de build. O `starter.html` da `design-taste-frontend` continua sendo o ponto de partida do HTML e do CSS.

**D-02 — Caminho base `/plantea/` em um ponto só.**
`site.config.js` exporta `base: '/plantea/'`; o `vite.config.js` usa esse valor como `base`. Links internos no HTML usam caminho relativo ou `%BASE%` substituído no build. Exceção: a `404.html` é servida pela hospedagem em qualquer endereço, então todos os links e arquivos dela são absolutos com `/plantea/`. Um teste percorre todos os links e arquivos das três páginas no build servido em `/plantea/` e falha em qualquer 404 (PRD, Critério de funcionalidade).

**D-03 — Link do portfólio em um ponto só.**
`site.config.js` exporta `portfolioUrl: 'https://github.com/luizisss'`. Um plugin de poucas linhas no `vite.config.js` (gancho `transformIndexHtml`) troca `%PORTFOLIO_URL%`, `%BASE%`, `%TITULO%` e `%DESCRICAO%` no HTML. Alternativa: variáveis `.env`, descartada porque `.env*` está no `.gitignore` e o valor precisa estar no repositório. Trocar o link = editar uma linha.

**D-04 — Modelo criado no Blender por script Python e exportado em GLB.** *(revisado em 2026-12-16)*
Recomendação do desenvolvedor amigo, decidida pelo Luiz: o modelo vem do Blender, cada camada como malha independente, exportado em GLB. Para continuar reproduzível e versionado, o modelo é **gerado por script**: `modelo/palmilha.py`, rodado com o Blender em modo sem janela (`blender --background --python modelo/palmilha.py`, comando `npm run modelo`), que constrói as três camadas e grava `public/modelos/palmilha.glb`. Ninguém edita o GLB à mão; mudar o modelo = mudar o script e regerar.
Geometria (o que o PRD Feature 2 exige, mantido do desenho anterior): contorno real de palmilha (calcanhar estreito, arco recuado do lado de dentro, frente mais larga), tamanho de referência 42 (cerca de 270 mm), unidade 1 = 1 mm no script e escala 0,001 no GLB (metros, padrão glTF). Relevo: arco plantar no lado de dentro, concha do calcanhar com borda levantada e espessura variável. Espessura por camada (soma 3 mm na frente e 6 mm no calcanhar): base 1,5 → 3,5 mm; amortecimento 1,0 → 2,0 mm; cobertura 0,5 mm constante. As três acompanham a mesma curva (cada uma é a de baixo deslocada pela espessura), com bordas arredondadas (bevel) e normais suaves.
Materiais (acabamento, recomendação do amigo): PBR por camada, exportados no GLB — base TPU com trama em losango (textura de normal ou geometria leve), amortecimento EVA fosco com micro-relevo de espuma, cobertura de tecido com textura de trama. Texturas em no máximo 1024 px; as do tecido em 2048 *(2026-12-27)*, porque a cobertura é a camada que aparece mais de perto e ficava pixelizada.
Âncoras dos rótulos: objetos vazios no GLB chamados `ancora_base`, `ancora_amortecimento`, `ancora_cobertura`.
Acabamento *(acrescentado em 2026-12-17)*: costura na borda da cobertura (geometria leve ou normal), perfuração de ventilação no tecido (furos em textura de normal e de cor, não na malha), poros na EVA (normal), colmeia do TPU com profundidade lida de perto (normal + oclusão no mapa de cor) e o logotipo "Plantea" gravado no calcanhar da cobertura (normal). Tudo dentro do mesmo orçamento.
Orçamento: até 60 mil triângulos no total; GLB até 2 MB *(era 1,5 até 2026-12-27; subiu com as texturas de 2048 do tecido)*.
Alternativas: geometria escrita direto no three.js (decisão anterior; trocada pelo pedido do Luiz); modelagem manual no Blender (não reproduzível, depende de quem modela). Custo: exige o Blender instalado na máquina de desenvolvimento; o site publicado só carrega o GLB.

**D-05 — Canvas fixo atrás da página inteira e coreografia por seção com GSAP ScrollTrigger.** *(revisado em 2026-12-17: roteiro da página inteira, aprovado pelo Luiz)*
Seguindo a skill `threejs-scroll` e as referências (eiaye.io/imersao: um objeto que acompanha a página; Goodhandover: explosão em cascata com rótulos presos às peças): um só canvas WebGL fixo atrás de todo o conteúdo; uma única fonte de rolagem (ScrollTrigger sobre a rolagem normal, Lenis no mesmo relógio, D-18); o estado da cena é aplicado no laço de quadros, nunca no evento de rolagem. Cada valor animado tem `alvo` e `atual`, e o atual persegue o alvo com fator independente da taxa de quadros (`1 - (1 - k)^(dt·60)`, k ≈ 0,06 câmera, 0,10 objeto, 0,12 cursor), o que dá a inércia das referências.
Cada seção do HTML declara a pose da palmilha (posição na tela, rotação, escala, abertura das camadas, efeito); um ScrollTrigger por seção interpola da pose anterior para a dela. Roteiro (valores exatos ajustados no protótipo e aprovados pelo Luiz):
| Seção | Estado da cena |
|---|---|
| Topo | palmilha montada, grande, inclinada, flutuando; inclina seguindo o cursor (no máximo ~8°) |
| Escaneamento | uma linha de luz percorre a palmilha; atrás dela o material real, à frente a nuvem de pontos (shader com plano de corte e pontos amostrados da malha) |
| Vista explodida (presa, ~3 telas, `scrub`) | camadas se separam em cascata (atraso por camada); a câmera para em cada camada em close (cobertura, EVA, base) com rótulo preso à âncora e texto ao lado; remonta no fim |
| Personalização *(2026-12-17)* | palmilha de lado; três botões de uso trocam a forma por alvos de deformação do GLB (`uso_corrida`, `uso_trabalho`; o dia a dia é a forma base), com a inércia do objeto; o progresso da rolagem não mexe na forma |
| Por dentro | a vista explodida aprovada (linha acima), com o close do logotipo |
| Mapa de apoio *(2026-12-17)* | vista de cima; arco, calcanhar e antepé acendem em coral um por vez, sincronizados com o texto; as zonas são faixas do comprimento e da largura definidas em código e aplicadas no sombreador da cobertura, sem mudar o GLB |
| Para quem é | palmilha menor, ao lado do conteúdo, girando com a rolagem; texto acende palavra por palavra |
| Especificações | palmilha pequena girando devagar |
| Perguntas frequentes | a palmilha sai de cena (escala e opacidade a zero) e o laço para de desenhar |
| Chamada final | formulário sobre o close gigante da colmeia do TPU |
| Rodapé | palmilha centralizada, girando com a rolagem |
Luz: ambiente de estúdio do three.js (`RoomEnvironment` + PMREM, sem baixar HDRI), já pronto em `public/modelos/ambiente.bin` *(2026-12-27)*: gerar na hora travava a página de 370 a 700 ms. `npm run ambiente` refaz o arquivo e precisa rodar quando a versão do three.js mudar. Tom ACES Filmic, uma luz direcional para a sombra de contato. Pós-processamento só se o protótipo mostrar ganho e o orçamento de quadros (D-14) permitir. Os rótulos são HTML posicionados pela projeção das âncoras. Fora da tela (aba oculta) o laço para. Alternativa: história só na seção da vista explodida (desenho anterior), trocada porque o Luiz a achou pouco interativa e distante das referências.

**D-06 — Gesto no visualizador sem prender a rolagem (Fluxo de UX, comportamento no celular).**
- Toque: o canvas tem `touch-action: pan-y`. Arrastar na vertical rola a página (o navegador cuida disso). Arrastar na **horizontal** gira o modelo em volta do eixo vertical. Não há pinça no canvas (pinça continua sendo o zoom da página).
- Mouse: arrastar gira (horizontal e vertical, com limites de inclinação). A roda do mouse **não** dá zoom no modelo, para não roubar a rolagem.
- Zoom: botões "Aproximar", "Afastar" e "Voltar à posição inicial" sobre o canvas, que funcionam com mouse, toque e teclado.
- *(revisto em 2026-12-19, tarefa visualizador-3d)* Como ficou: quem recebe o gesto é a área da palmilha no topo (`[data-gesto-de-giro]`, sobre o canvas, com `touch-action: pan-y`); o canvas segue com `pointer-events: none` porque o texto fica por cima dele. Toque gira só no eixo horizontal; mouse gira na horizontal e inclina na vertical (±0,35 rad). O giro vale só no topo (campo de pose `gesto`) e volta com inércia ao sair. **Sem botões de zoom:** a palmilha acompanha a rolagem pela página inteira, então não há visualizador parado para aproximar; o giro é decorativo, sem equivalente por teclado (candidato a ficar focável se o portão de acessibilidade pedir). Os textos "Aproximar · Afastar · Voltar à posição inicial" do COPY.md ficam sem uso.
- Teclado: o canvas recebe foco; setas giram, `+` e `-` aproximam e afastam.
- Implementação: `OrbitControls` do three.js com `enableZoom: false` e `enablePan: false` no mouse; no toque, tratamento próprio de `pointermove` só no eixo horizontal (o `OrbitControls` com toque de um dedo também gira na vertical e prenderia a rolagem). Na vista explodida, o gesto é desligado e a câmera segue um caminho fixo.
Alternativa: exigir dois dedos para girar. Descartada: gesto pouco descoberto e conflita com a pinça da página.
Design aplicado e aprovado (2026-12-17, ajustes/design-sobre-experiencia-3d): close do logotipo gravado entre a cobertura e a EVA (seção das camadas passa de 4 para 4,5 telas); campo `rasante` na pose, que deita a luz principal no close da EVA sem uma terceira luz; luz de recorte configurável pela aparência; pontos do escaneamento em mistura aditiva com tamanhos variados que assentam no material, e linha de luz com brilho sem pós-processamento; sem MSAA (`antialias: false`), compensado pela densidade maior; camadas desenhadas de cima para baixo; redesenho só quando algo muda; densidade adaptativa que volta a subir (um passo após 5 s acima de 58 fps, valor que falhou fica bloqueado por 10 s); fundo roxo atrás do canvas nas seções do escaneamento, das camadas e do rodapé. Medido nesta máquina (GeForce 210): de 32–49 fps para 48–60 fps nas seções em 1440 px.

Protótipo aprovado (2026-12-17): seções presas com `position: sticky` em vez do `pin` do ScrollTrigger (sem saltos com o Lenis); altura de cada seção derivada do roteiro; densidade adaptativa do renderizador (cai até 0,6 quando os quadros demoram e volta a subir); com movimento reduzido, Lenis e o menu da história ficam desligados e as poses são fixas. No protótipo não há gesto de arrastar, só a inclinação pelo cursor no topo; o arrasto de D-06 é decidido em modelo-3d/visualizador-3d.

Revisão de 2026-12-17: no topo, a palmilha também inclina levemente seguindo o cursor (sem clique), com a inércia de D-05. Como a palmilha passa a acompanhar a página, o gesto de girar por arrasto fica restrito ao topo; a decisão final do gesto sai do protótipo e é registrada aqui.
*(acrescentado em 2026-12-27, aprovação do design)* **Nitidez:** o canvas é desenhado a 2× a densidade da tela, até densidade 2 e com teto de pixels de uma tela 4K, e acompanha o redimensionamento e o zoom do navegador. Se os quadros caem, a primeira coisa cortada é esse excesso; o modo leve só é considerado depois. **Larguras médias:** formato `medio` (768 a 1199 px) no roteiro e no CSS, com o texto de um lado e a palmilha do outro.
*(acrescentado em 2026-12-19, tarefa visualizador-3d)* Roteiro da página: `ROTEIRO_DA_PAGINA` em `src/3d/cena/roteiro.js`, com as cenas novas `personalizacao` (de lado, pesos `uso_corrida`/`uso_trabalho` com inércia, só nesta seção), `mapa-de-apoio` (vista de cima, etapas `arco`, `calcanhar`, `antepe`; a zona ativa acende em coral no sombreador da cobertura, faixas de `src/3d/cena/zonas.js`), `especificacoes` (pequena, girando devagar) e `perguntas` (`presenca` 0, nenhum quadro desenhado). O terceiro passo de como funciona é `data-etapa="chega"`. Seções presas: escaneamento 250vh, camadas 450vh, mapa de apoio 300vh. Com `html.com-3d`, os renders cedem lugar (o do topo fica `visibility: hidden`, sem mexer no layout; os das camadas somem; personalização e mapa guardam o espaço); com movimento reduzido, personalização e mapa mostram os renders e a palmilha sai de cena nelas. Os fundos das seções viraram `::before` atrás do canvas.


**D-07 — Carregamento: imagem primeiro, 3D depois.**
A imagem estática do topo é um `<img>` WebP com `srcset` (larguras 480, 800, 1200), `fetchpriority="high"`, dimensões declaradas. Ela é o LCP. O código do 3D é um pedaço separado (`import()` dinâmico) carregado só depois do evento `load`, em `requestIdleCallback` (com recuo para `setTimeout`), e só se as condições abaixo forem verdadeiras. Quando o primeiro quadro do 3D fica pronto, ele aparece por cima da imagem com uma transição de opacidade (sem mudar tamanho, CLS zero).
*(acrescentado em 2026-12-27, pedido do Luiz)* Tela de carregamento na abertura: o `index.html` traz a tela, o estilo e um script curto no próprio arquivo, então ela aparece antes de qualquer outro arquivo. Sai quando o 3D fica pronto (`com-3d`), quando a página fica sem ele (`sem-3d`) ou em 4 s, o que vier primeiro. Sem JavaScript ela não aparece. Para a página não travar enquanto carrega: o primeiro contexto WebGL é criado num worker (`src/js/aquecer-gpu.js`), a luz vem pronta (D-05), as texturas vão para a GPU uma por tarefa depois da compilação e as etapas longas devolvem a vez ao navegador (`src/3d/cena/ceder.js`).

**D-08 — O 3D fica sempre; modo leve para aparelho lento.** *(revisto em 2026-12-17 a pedido do Luiz: "mantém o 3D sempre, no máximo alguma alternativa mais leve no site em geral para computadores lentos")*
O modo sem 3D (classe `sem-3d` no `<html>`) existe só quando o 3D não tem como rodar:
1. não há WebGL2 nem WebGL;
2. o carregamento do pedaço do 3D ou do modelo falha ou dá erro.
Em qualquer outro caso o 3D fica. Aparelho lento recebe o **modo leve** (classe `3d-leve` no `<html>`), sem perder a palmilha nem a coreografia:
3. começa no modo leve se o navegador pede economia de dados (`navigator.connection.saveData`) ou o aparelho declara 2 GB ou menos de memória (`navigator.deviceMemory`);
4. entra no modo leve, em degraus, quando a média de quadros fica abaixo de 40 fps (`src/3d/cena/quadros-baixos.js`, com 0,5 s de aquecimento): (a) densidade de pixels mínima; (b) nuvem de pontos do escaneamento reduzida ou trocada por uma transição simples de material; (c) sem sombra de contato e sem brilho aditivo; (d) efeitos da página em geral mais leves (texto que acende sem animação por palavra, sem a inclinação pelo cursor). Cada degrau é aplicado uma vez, sem voltar atrás na mesma visita, e não há aviso ao visitante. `?3d=sempre` deixa de existir; `?quadros-minimos` (só com `?teste`) força os degraus nos testes.
No modo sem 3D: o topo fica com a imagem estática; a vista explodida vira uma sequência de quatro renders (abertura 0, 1/3, 2/3 e 1) trocados pela rolagem, com os rótulos em HTML (Fluxo de UX, "Sem WebGL").

**D-09 — Movimento reduzido.**
Com `prefers-reduced-motion: reduce`: sem giro automático nem transições; o visualizador do topo continua girável pelo gesto (é ação do visitante, não animação); a seção das camadas mostra o render aberto (abertura 1) com os rótulos, sem depender da rolagem. Revelações de seção ficam desligadas. *(Acrescentado em 2026-12-17:)* sem inclinação pelo cursor, sem escaneamento animado (a palmilha aparece já com material) e sem acompanhamento de seção em seção: a palmilha fica numa pose fixa por seção, trocada sem transição.

**D-10 — Renders gerados por script a partir do GLB, versionados no repositório.** *(revisado em 2026-12-16)*
`npm run renders` abre uma página interna de render (fora do build publicado) no Chrome via Playwright, carrega o mesmo `public/modelos/palmilha.glb`, fotografa os ângulos pedidos e converte para WebP com sharp, nas larguras do `srcset`. Lista mínima: topo; estágios da vista explodida (montada, aberta, cada camada); detalhe do arco; detalhe do calcanhar; vista de cima; imagem do Open Graph em JPG 1200×630. Os arquivos ficam em `public/renders/` e são versionados. Custo: regerar quando o modelo mudar.

**D-11 — Ilustrações em SVG próprio.**
"Para quem é" e o mapa de apoio usam SVG desenhado no projeto (inline no HTML, cores do tema), mais renders. Logotipo: texto "Plantea" com um símbolo simples em SVG (Feature 13). Nenhuma foto de banco (Feature 14).

**D-12 — Formulário que funciona sem JavaScript e não envia dado.**
`<form action="%BASE%obrigado/" method="get">` com os campos **sem atributo `name`**: sem JavaScript, o navegador valida pelos atributos HTML e, ao enviar, vai para `obrigado/` sem nenhum dado no endereço. Com JavaScript, o formulário ganha `novalidate`, a validação é feita por `formulario.js` com mensagens em texto ligadas a cada campo (`aria-describedby`), o foco vai para o primeiro erro, e o envio válido faz `location.assign` para `obrigado/`. Nada vai para `localStorage`, cookie, URL ou rede (PRD, LGPD e Feature 10). Alternativa: só JavaScript; descartada para a página continuar inteira sem ele.

**D-13 — Fonte local.**
Uma família (de preferência variável), em `woff2` com subconjunto latino, servida de `public/fontes/`, com `preload` e `font-display: swap`, e uma fonte de recuo com métricas ajustadas (`size-adjust`) para não mexer no layout (CLS). Nenhuma fonte de serviço externo (sem rastreamento, PRD LGPD). A escolha da família fica para a etapa de visual, pela `design-taste-frontend`.

**D-14 — Medição dos 60 fps (pendência do PRD).**
Método: **simulação automatizada e repetível**, mais uma conferência em aparelho real.
- Comando: `npm run medir:quadros` (`scripts/medir-quadros.mjs`), contra o build servido localmente em `/plantea/`.
- Ambiente: Chrome **com janela e GPU ativa** (não headless, para não cair na renderização por software), emulação do celular de referência a 390×844 com densidade 3 (o renderizador limita a densidade a 2), CPU desacelerada 4× pelo protocolo do DevTools (`Emulation.setCPUThrottlingRate`).
- Trechos medidos, 5 segundos cada, após 2 segundos de aquecimento: (a) **topo**, modelo girando por um gesto horizontal simulado contínuo; (b) **vista explodida**, rolagem contínua do início ao fim da seção das camadas e de volta.
- Coleta: intervalos entre quadros de `requestAnimationFrame` na página.
- Critério de aceite: em cada trecho, **mediana ≥ 58 fps** e **percentil 95 do intervalo entre quadros ≤ 20 ms**, e o 3D não pode ter caído no modo sem 3D durante a medição.
- Saída: um JSON em `shots/quadros-AAAA-MM-DD.json` (pasta ignorada pelo git) e o resumo no terminal; o resultado entra no relatório de qualidade.
- Conferência em aparelho real: o Luiz abre a página com `?quadros` no próprio celular, que mostra um contador de fps no canto; registra o modelo do aparelho e os valores dos dois trechos. Serve para confirmar a simulação, não substitui o critério automático.
- Limite conhecido: desacelerar a CPU não desacelera a GPU do computador. Por isso o orçamento de geometria e de pixels (D-04, densidade máxima 2, sem sombra em tempo real, uma luz direcional e uma luz de ambiente) é parte do critério, e o modo leve de D-08 protege o celular fraco sem tirar o 3D.

**D-15 — Publicação no Cloudflare por comando.** *(revista em 2026-12-28)*
`npm run publicar:cloudflare` constrói o site, monta `build/cloudflare/` e publica pelo Wrangler (`wrangler.jsonc`, só arquivos estáticos). O endereço público vem de `SITE_URL`, no `.env` local. O GitHub Actions só testa e constrói. Decisão anterior, substituída:
Um workflow em `.github/workflows/` roda `npm ci` e `npm run build` e publica `dist/` no GitHub Pages pelas ações oficiais do Pages. `dist/` não vai para o repositório. O arquivo pode ser escrito antes, mas o Pages só é ativado na Etapa 7, com aprovação do Luiz (PRD, Hospedagem). Alternativa: branch `gh-pages` com `dist/` versionado; descartada porque mistura saída de build com código.

**D-16 — Dados estruturados e metadados.**
Em `index.html`: `<title>`, meta descrição, Open Graph (`og:title`, `og:description`, `og:image` com o render JPG em endereço absoluto, a partir de `SITE_URL`, `og:type=website`) e JSON-LD `Organization` com nome Plantea, `url` e `logo`, e uma `description` que diz que é marca fictícia de portfólio. Sem `Product`, `Offer` nem `FAQPage` (PRD, SEO básico). `obrigado/` e `404.html` com `noindex`.

**D-17 — Testes.**
- Ponta a ponta com Playwright (`npm test`), contra o build servido em `/plantea/`: fluxo completo em 390 e 1440 px; todos os botões "Quero a minha" chegam ao formulário; erros de validação em texto; envio válido chega à página de obrigado sem dado na URL e sem requisição de rede além dos arquivos do próprio site; links e arquivos sem 404; console sem erro; sem rolagem lateral em 390, 768, 1024 e 1440; modo sem 3D (WebGL desligado) com a página completa; movimento reduzido com a vista aberta.
- Desempenho: `npm run lighthouse` (Lighthouse no perfil de celular, 3 rodadas, mediana).
- Quadros: `npm run medir:quadros` (D-14).
- Unidade, só onde há lógica pura: validação do formulário e inspeção do GLB (nomes das malhas e âncoras, contagem de triângulos, espessura medida no calcanhar e na frente, tamanho do arquivo), com o executor de testes do próprio Node (`node --test`) e uma biblioteca de leitura de glTF como dependência de desenvolvimento.

**D-18 — Rolagem suave com Lenis, só no computador.** *(novo em 2026-12-16)*
Recomendação do amigo, decidida pelo Luiz. `new Lenis({ autoRaf: false })` com `lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t * 1000))` e `gsap.ticker.lagSmoothing(0)` (um só relógio, conforme a documentação do Lenis e a skill `threejs-scroll`). Toque: rolagem nativa (`syncTouch` no padrão `false`), o que mantém o PRD "no celular o 3D não prende a rolagem". Movimento reduzido: `respectReducedMotion` no padrão `true` (o Lenis para de suavizar). Teclado, âncoras e foco continuam funcionando (teste na qualidade). Custo: mais uma dependência pequena e um risco de atrapalhar INP, medido no portão de desempenho; se reprovar, sai sem mudar o resto.

## Contratos de dados/API/interfaces

### `site.config.js`

```js
export default {
  base: '/plantea/',                         // caminho base do site
  siteUrl: process.env.SITE_URL ?? 'https://plantea.example/plantea/', // real no .env
  portfolioUrl: 'https://github.com/luizisss',
  titulo: 'Plantea — palmilha sob medida (projeto de portfólio)',
  descricao: '…',                            // escrita na etapa de copy
}
```

Marcadores substituídos no HTML pelo build: `%BASE%`, `%SITE_URL%`, `%PORTFOLIO_URL%`, `%TITULO%`, `%DESCRICAO%`. Nenhum marcador pode sobrar no `dist/` (o teste procura `%[A-Z_]+%`).

### Formulário de demonstração (`#pedido`)

| Campo | `id` | Tipo HTML | Regra | Mensagem de erro (texto) |
|---|---|---|---|---|
| Nome | `pedido-nome` | `text`, `autocomplete="name"` | obrigatório; 2 a 80 caracteres depois de tirar espaços das pontas | "Escreva seu nome." / "O nome precisa ter entre 2 e 80 letras." |
| E-mail | `pedido-email` | `email`, `autocomplete="email"` | obrigatório; formato de e-mail | "Escreva seu e-mail." / "Confira o e-mail: falta algo como nome@exemplo.com." |
| Tamanho do calçado | `pedido-tamanho` | `select` | obrigatório; inteiro de 34 a 46 | "Escolha o tamanho do calçado." |
| Uso | `pedido-uso` (grupo) | `radio` × 3: `dia-a-dia`, `corrida`, `trabalho` | obrigatório; um dos três | "Escolha para que você vai usar." |

- As mensagens finais são revistas na etapa de copy; o comportamento é este.
- Antes do botão de envio, o aviso: produto fictício, nenhum dado é enviado nem guardado.
- Envio válido: navegação para `%BASE%obrigado/`, sem parâmetros. Nenhum `name` nos campos, nenhum `fetch`/`XMLHttpRequest`/`sendBeacon`, nada em armazenamento do navegador.
- Validação pura exportada para teste: `validarPedido({nome, email, tamanho, uso}) → { valido: boolean, erros: { [campo]: string } }`.
- *(2026-12-19, tarefa formulario-demonstracao)* Mensagens finais: as da seção 11 do `COPY.md` (aprovadas), não as desta tabela. Uso: os rádios ficam sem `name` (nada vai na URL sem JS); com JS, `src/js/formulario.js` garante a escolha única e a obrigatoriedade; **sem JS o uso é opcional e não exclusivo** (nome, e-mail e tamanho seguem obrigatórios pelo HTML). Cada rádio é uma parada do Tab, sem navegação por setas.

### Modelo GLB (`public/modelos/palmilha.glb`) e módulo do modelo (`src/3d/modelo/`) *(revisado em 2026-12-16)*

GLB gerado por `modelo/palmilha.py`:
- Malhas, nesta ordem de baixo para cima, com estes nomes exatos: `base`, `amortecimento`, `cobertura` (cada uma com o seu material: `TPU`, `EVA`, `Tecido`).
- Vazios (âncoras dos rótulos): `ancora_base`, `ancora_amortecimento`, `ancora_cobertura`.
- Unidade: metros (escala glTF); comprimento total 0,27 m ± 0,01; espessura somada 6 mm ± 0,3 no calcanhar e 3 mm ± 0,3 na frente.
- Até 60 mil triângulos; arquivo até 2 MB.
- *(2026-12-17)* Alvos de deformação (shape keys do Blender exportadas como morph targets) com os mesmos nomes nas três malhas: `uso_corrida` (arco mais alto, concha mais funda, espuma mais firme e fina na frente) e `uso_trabalho` (frente mais larga, espuma mais grossa). A forma base é o uso dia a dia. Cada alvo respeita as espessuras acima com tolerância de ±1 mm e não muda o comprimento; as camadas continuam sem se atravessar em qualquer combinação.

```js
carregarPalmilha(url) → Promise<{
  grupo: THREE.Group,                       // a cena do GLB
  camadas: { base, amortecimento, cobertura },   // THREE.Mesh
  ancoras: { base, amortecimento, cobertura },   // THREE.Object3D
}>
```

### Módulo da experiência 3D (`src/js/experiencia-3d.js`) *(revisado em 2026-12-17, protótipo aprovado; modo leve em 2026-12-19)*

```js
iniciarExperiencia3d({ canvas, secoes, rotulos, urlModelo, urlAmbiente, movimentoReduzido, cursor, densidadeMinima,
                       aparencia, aoQuadrosBaixos(media), quadrosMinimos, comecarLeve, aoDegrauLeve(degrau) }) → Promise<{
  estado(),    // cópia do estado da cena (seção, pose alvo e atual, camadas, densidade, quadrosIniciais, quadrosDoLaco, degrausLeves), para teste e diagnóstico
  destruir(),  // libera geometrias, materiais e o contexto WebGL
}>
```
`secoes` são os elementos com `data-cena`, na ordem do HTML; a pose de cada um vem de `src/3d/cena/roteiro.js` (formatos largo, médio e estreito, poses fixas do movimento reduzido). `aparencia` traz as cores da página (luz de recorte, pontos do escaneamento); Modo leve (D-08, itens 3 e 4; `src/3d/cena/degraus-leves.js`): os degraus, na ordem, são `densidade-minima` (densidade travada no mínimo), `escaneamento-simples` (35% dos pontos de cada camada), `sem-sombra-e-brilho` (sem sombra de contato; pontos e linha em mistura normal, sem halo) e `efeitos-leves` (sem inclinação pelo cursor; a página deixa o texto que acende todo aceso). Abaixo do mínimo, a própria experiência aplica o próximo degrau e recomeça o aquecimento e a janela de medição, até esgotar os degraus; depois chama `aoQuadrosBaixos(media)`, que é só notificação. `aoDegrauLeve(degrau)` é chamada a cada degrau aplicado (a página põe `3d-leve` no `<html>` e, no último, acende o texto). `comecarLeve` aplica os quatro degraus antes do primeiro quadro. `estado().degrausLeves` lista os degraus aplicados (vazia = cena completa). Nenhum caminho sai do 3D por lentidão. Em `src/js/suporte-3d.js`, `motivoParaFicarSem3d()` devolve só `'sem-webgl'` ou `null`, e `motivoParaComecarLeve()` devolve `'economia-de-dados'`, `'pouca-memoria'` ou `null`.

### Estados no `<html>` (classes, lidas pelo CSS)

| Classe | Quando |
|---|---|
| `js` | JavaScript rodou |
| `sem-3d` | D-08, itens 1 e 2 (sem WebGL ou falha ao carregar) |
| `3d-leve` | D-08, itens 3 e 4 (aparelho lento: o 3D fica, mais leve) |
| `carregando` | tela de carregamento na abertura, por até 4 s (D-07) |
| `com-3d` | o primeiro quadro do 3D foi desenhado |
| `movimento-reduzido` | `prefers-reduced-motion: reduce` |

### Rótulos das camadas

Texto único, no HTML, numa lista (`<ol>`) da seção das camadas: título e uma frase por camada (base, amortecimento, cobertura). Na vista explodida, o JavaScript posiciona essa mesma lista sobre o canvas (projeção das âncoras); no modo sem 3D ela fica ao lado dos renders. O canvas tem `role="img"` e `aria-label` com a descrição em texto do modelo (PRD, Acessibilidade).

### Eventos de rastreamento

Nenhum (PRD, fora de escopo).

## Critérios de aceitação por capacidade

| Capacidade (PRD) | Precisa ser verdade |
|---|---|
| F1 Topo | Em 390×844, o `h1`, o subtítulo, o botão "Quero a minha" e o aviso de portfólio aparecem sem rolar. A imagem estática do topo é o elemento de LCP no Lighthouse. O 3D só é requisitado depois do `load`. |
| F2 Modelo | `npm run modelo` regera `public/modelos/palmilha.glb` sem erro; o teste de inspeção confirma as três malhas e as três âncoras com os nomes do contrato, a espessura somada (6 mm ± 0,3 no calcanhar, 3 mm ± 0,3 na frente), comprimento 0,27 m ± 0,01, até 60 mil triângulos e até 2 MB. Nos renders de detalhe, arco, concha e os materiais das três camadas são visíveis. |
| F3 Experiência 3D | *(revisto em 2026-12-17)* A palmilha aparece em todas as seções do roteiro de D-05 com a pose de cada uma; rolando para baixo: topo inclinável pelo cursor, escaneamento, vista explodida presa com parada em close em cada camada (texto visível ao lado) e remontagem, close da colmeia na chamada final e rodapé; rolando para cima, tudo se desfaz na ordem inversa. Teste: em posições conhecidas da rolagem, a pose (posição, rotação, abertura das camadas) segue o roteiro e a ida e a volta dão os mesmos valores; com movimento reduzido, as poses são fixas. |
| F4 Para quem é | Seção com o contexto de quem passa o dia em pé, corre ou sente desconforto ao caminhar, sem as palavras de promessa da lista do nicho, com render ou SVG próprio. |
| F5 Mapa de apoio | *(revisto em 2026-12-17)* Exatamente três zonas (arco, calcanhar, antepé) acendem na palmilha 3D vista de cima, cada uma com texto curto de apoio; no modo sem 3D, render da vista de cima com as zonas. Nenhum nome de doença ou dor no texto (busca das expressões proibidas). |
| F6 Como funciona | Três passos, nesta ordem: escanear pelo celular; modelagem e impressão 3D; chegada pelo correio. |
| F7 Bloco do produto | Um único bloco com três atributos, as sete especificações do PRD exatamente como aprovadas e a garantia de ajuste de 60 dias, com a marcação "fictício" visível. |
| F8 Perguntas frequentes | Respondem preço, "funciona?", "preciso de receita?" (resposta neutra que diz que o projeto é fictício e que dor persistente deve ser avaliada por um profissional de saúde) e dúvidas sobre o escaneamento. Funcionam com teclado (`<details>`/`<summary>` ou botões com `aria-expanded`). |
| F9 Chamada final | *(revisto em 2026-12-17)* Seção com o formulário (F10) sobre o close da colmeia; todo botão "Quero a minha" leva até ele. |
| F10 Formulário | Os quatro campos do contrato, com `label`; erro em texto ligado ao campo; envio inválido não navega; envio válido abre `obrigado/` sem parâmetros e sem requisição de rede; o aviso de dados fica antes do botão. Funciona também sem JavaScript (D-12). |
| F11 Obrigado | Confirma o pedido de demonstração, repete que é fictício e tem link de volta para `%BASE%`. |
| F12 Rodapé | "Projeto de portfólio, marca e produto fictícios" e o link do portfólio vindo de `site.config.js` (o teste compara o `href` com o valor do arquivo). |
| F13 Identidade | Logotipo em SVG com texto "Plantea" e símbolo próprio, com nome acessível. |
| F14 Imagens | Toda imagem do site está em `public/renders/` (gerada por `npm run renders`) ou é SVG do projeto; nenhuma imagem externa; renders em WebP com `srcset` e dimensões declaradas. |
| F16 Personalização | *(2026-12-17)* Três botões de uso (dia a dia, corrida, trabalho), com `aria-pressed`, operáveis por teclado; cada um leva a palmilha à forma do seu alvo de deformação (teste: pesos dos alvos no estado da cena) e troca o texto que diz o que mudou; sem 3D ou com movimento reduzido, troca o render. O teste do GLB confirma os dois alvos nas três malhas e as espessuras de cada um. |
| F15 404 | `404.html` no mesmo visual, com link absoluto para `/plantea/`; abrir `/plantea/qualquer-coisa` no servidor de teste mostra essa página com estilos carregados. |
| Ação única | Todos os botões "Quero a minha" apontam para `#pedido`; não há outro botão de ação. |
| Celular sem prender rolagem | Em 390 px com toque emulado, um arrasto vertical começando sobre o canvas rola a página; um arrasto horizontal gira o modelo e não rola. |
| Modo sem 3D | Com WebGL desligado (e, num segundo teste, com o pedaço do 3D bloqueado), a página tem a imagem do topo, a sequência de renders da vista explodida e os rótulos em texto, sem erro no console. |
| Modo leve *(2026-12-17)* | Com `?teste&quadros-minimos=999` (abaixo do mínimo em qualquer máquina), o canvas continua desenhando, `<html>` ganha `3d-leve` e nunca `sem-3d`, os degraus aparecem no estado da cena e não há aviso; com `saveData` ou `deviceMemory` 2 simulados, a página começa em `3d-leve` com o 3D ligado. |
| Movimento reduzido | Com `reducedMotion: 'reduce'`, a seção das camadas mostra a vista aberta com os rótulos sem rolar, e não há animação contínua. |
| Desempenho | Lighthouse celular ≥ 90 (mediana de 3); LCP ≤ 2,5 s; CLS ≤ 0,1; TBT como aproximação de INP no laboratório ≤ 200 ms. |
| 60 fps | `npm run medir:quadros` passa nos dois trechos pelo critério de D-14. |
| Acessibilidade | Um `h1`; títulos sem pular nível; contraste AA; tudo operável por teclado, com foco visível; `lang="pt-BR"`; canvas com descrição em texto; rótulos das camadas em texto; nenhum erro do axe de nível A ou AA. |
| Compatibilidade | Testes de ponta a ponta passam em Chromium, Firefox e WebKit (Playwright) nas larguras 390, 768, 1024 e 1440, sem rolagem lateral. Edge é coberto pelo Chromium. |
| Nicho de saúde | Busca automática no HTML final pelas expressões proibidas (cura, curar, tratar, eliminar a dor, aprovado por médicos, garantia de resultado, antes e depois, últimas unidades, depoimento) sem achado; aviso de portfólio presente no topo, junto ao formulário e no rodapé. |
| SEO | Título, meta descrição, Open Graph com imagem absoluta e JSON-LD `Organization` válido; sem `Product`/`Offer`. |
| Caminho base | Nenhum link ou arquivo com 404 no build servido em `/plantea/`; nenhum marcador `%…%` no `dist/`. |
| Manutenção | `npm ci && npm run build` gera `dist/` do zero; nenhum segredo no repositório; `npm audit` sem vulnerabilidade alta ou crítica nas dependências de produção. |

## Dependências externas

| Dependência | Para quê | Se falhar ou mudar |
|---|---|---|
| Cloudflare Workers, só arquivos estáticos (plano gratuito) | Hospedagem do site; acessos a arquivos estáticos são grátis e sem limite | Site fora do ar; sem meta de SLA (PRD). O `dist/` serve em qualquer hospedagem estática que aceite o caminho base. |
| GitHub Actions | Build e publicação | Publicação manual do `dist/` como recurso. |
| three.js (npm) | Modelo e visualizador | Versão fixada no lockfile; mudança de API só ao atualizar de propósito. |
| GSAP 3 + ScrollTrigger (npm) | Linha do tempo da vista explodida ligada à rolagem | Licença padrão gratuita da GSAP; versão fixada no lockfile. Sem JavaScript do 3D, a página continua inteira (modo sem 3D). |
| Lenis 1 (npm, MIT) | Rolagem suave no computador | Pode ser removido sem afetar o resto (D-18). |
| Blender 4.5 LTS (desenvolvimento) | Gerar o GLB por script | Só afeta quem regera o modelo; o GLB fica versionado no repositório. |
| Vite (npm, desenvolvimento) | Build | Idem. |
| Playwright, sharp, Lighthouse (npm, desenvolvimento) | Testes, renders, medição | Não afetam o site publicado. |

Nenhum serviço em tempo de execução: sem fonte externa, sem CDN, sem rastreamento, sem envio de formulário.

## Riscos técnicos e mitigação

| Risco | Mitigação |
|---|---|
| O relevo gerado em código fica artificial ou com defeitos (faces invertidas, camadas se atravessando) | Modelo em funções puras com testes de unidade (espessura, ordem das camadas); renders de detalhe conferidos pelo Luiz antes do visual final; tarefa própria no plano para o modelo, antes da cena. |
| 60 fps não se sustenta em celular comum | Orçamento de triângulos e densidade de pixels (D-04, D-14); laço de quadros parado fora da área visível e com a aba escondida; modo leve em degraus abaixo de 40 fps, sem sair do 3D (D-08). |
| Medição por simulação não representa a GPU do celular | Conferência em aparelho real com `?quadros` (D-14), registrada no relatório; limite declarado. |
| O 3D piora LCP ou INP | Imagem estática como LCP; 3D carregado após `load` e em tempo ocioso, num pedaço separado; nada do 3D na thread principal antes disso. |
| Gesto no celular prende a rolagem | `touch-action: pan-y`, giro só no eixo horizontal, sem pinça nem roda (D-06); teste automatizado de arrasto vertical. |
| Caminho base quebra links (especialmente na 404) | Um ponto de configuração (D-02); teste que percorre todos os links no build servido em `/plantea/`. |
| Renders desatualizados depois de mudar o modelo | Renders gerados por um comando (D-10); o plano inclui regerar e conferir quando o modelo mudar. |
| Copy escorrega para promessa de saúde | Lista de expressões proibidas verificada no HTML final; revisão do Luiz sobre a copy antes do visual (PRD, Conteúdo). |
| Vazamento de dado pelo formulário | Campos sem `name`, nenhuma chamada de rede, teste que monitora as requisições no envio (D-12). |
| Regras de camadas violadas (lógica de validação ou de modelo no HTML/CSS) | Validação e modelo em módulos puros com testes; a camada de Apresentação só tem marcação e estilo. Não há persistência, então não há risco de N+1. |

## Nível de rigor da especificação

**Spec-First, leve.** Porte Pequeno e projeto de portfólio sem evolução contínua prevista; a regra da fábrica para porte Pequeno é spec-first leve. O SDD guia a construção e a Etapa 6 (qualidade) mede contra os critérios de aceitação acima; mudança de comportamento durante a construção é registrada em `agent_context/CHANGELOG.md`, mas o SDD não é mantido depois da entrega.

## Segunda fase: painel administrativo (aprovada em 2026-12-29)
Escrita em 2026-12-28, lendo o Painel Admin Universal (`D:/ClaudeCode/projetos/painel-admin-universal`, `docs/INSTALAR.md` e código). Construída e testada em 2026-12-29; o que mudou em relação à proposta está em "Como ficou".

**D-19 — A Plantea vira um app do monorepo do painel.** Os pacotes `@painel/*` não estão no npm e só funcionam lá dentro, então o site entra como `apps/plantea` (Astro no Cloudflare Workers). Alternativa: publicar os pacotes; descartada por enquanto, por ser trabalho do painel e não deste site. Consequência: aquele repositório não tem remoto no GitHub, então o repositório público da Plantea ficaria com a versão da primeira fase. Confirmado pelo Luiz em 2026-12-29; o repositório do painel passou a ter remoto privado (`luizisss/painel-admin-universal`).

**D-20 — O HTML atual é mantido.** A marcação de `index.html` vai para componentes Astro com as mesmas classes, ids e atributos `data-*`, porque os scripts e a cena 3D dependem deles. `src/js`, `src/3d` e `src/estilos` não mudam de comportamento. O Tailwind do painel não pode alcançar os estilos do site: conferir o `global.css` da demo antes de importá-lo.

**D-21 — Textos originais como reserva.** Os textos aprovados ficam num arquivo do app. A página usa o conteúdo publicado (`retratoPublicado()`) e, campo a campo, cai no original quando ele falta. Sem isso, o site responde 404 até a primeira publicação.

**D-22 — Módulos ligados:** `paginas` e `seo`. Desligados: `midias`, `cadastros`, `empresa` e `caixaEntrada`. As seções são `fixa` e `unica`; perguntas e especificações usam o campo `lista`.

**D-23 — Endereços.** O site passa para a raiz do domínio e `/plantea/` redireciona para ela; o painel fica em `/admin`. A versão nova sobe primeiro como outro Worker, para teste. Só depois da aprovação do Luiz ela substitui o Worker `plantea` atual, que é o plano de volta.

**D-24 — Custo zero.**

| Serviço | Uso | O que acontece no limite |
|---|---|---|
| Cloudflare Workers, plano gratuito | site e painel; arquivos estáticos não contam | acima de 100 mil acessos por dia, responde erro e não cobra |
| Neon, plano gratuito | usuários e rascunhos; o site publicado não consulta o banco | o banco é suspenso até o mês seguinte, sem cobrar (1 GB e 100 horas de computação por projeto; neon.com/docs, 2026-12-28) |
| Cloudflare R2 | um arquivo JSON com o conteúdo publicado | **cobra** o que passar de 10 GB, 1 milhão de gravações ou 10 milhões de leituras por mês, somando todos os sites da conta |
| Turnstile e Resend | proteção do login; e-mail de senha | confirmar os limites gratuitos |

O R2 é o único que poderia cobrar. Cada visita lê o arquivo uma vez, e 100 mil acessos por dia dão cerca de 3,1 milhões de leituras por mês. O Worker gratuito para antes de a cota acabar, desde que a conta continue no plano gratuito. O limite de acessos e a cota são da conta inteira. Guardar o arquivo no próprio banco eliminaria o R2, mas exige mudar o painel.

**Como ficou (2026-12-29)**
- Uma página Astro só (`index.astro`) com a marcação original, em vez de um componente por seção: 14 capturas iguais às do site no ar, pixel a pixel.
- Destaque dos títulos: `*entre asteriscos*`. O texto do painel é sempre escapado, nunca vira HTML.
- Também editáveis: os três destaques ao lado da ficha técnica. Fixos: nomes dos usos (o formulário usa os mesmos), textos dos botões e avisos de portfólio.
- O título original da busca (66 caracteres) passa do limite do painel (60): o campo nasce vazio e a página usa o original.
- Sem Turnstile nem Resend: o painel só usa o Turnstile em formulário público, e o login tem limite de tentativas próprio.
- Falha ao ler o R2 não derruba a página: o middleware do painel foi ajustado (testado com o conteúdo corrompido de propósito).
- Limite conhecido: o editor mostra setas para reordenar seções, mas a página ignora a ordem.
- CPU medida no ar: página 2 ms de mediana e 4 no p95 (73 acessos, um de 14); editor 8 a 11; salvar e importar 12 a 16. Nenhuma requisição cortada.

**Riscos**
- A página passa a ser montada a cada acesso, com 10 ms de CPU no plano gratuito. Medir cedo; se passar, guardar o HTML pronto.
- Trocar Vite por Astro pode alterar a ordem de carga do 3D e a tela de carregamento. Refazer Lighthouse e medição de quadros.
- Texto maior que o original pode quebrar o layout. Cada campo ganha um máximo, testado em 360 px.
