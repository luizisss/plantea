# PRD — LP Ortopedia (marca fictícia "Plantea")

> Projeto de portfólio e estudo. Marca e produto fictícios. Fonte das decisões: `agent_context/projeto/BRIEFING.md`.
> **Status: aprovado pelo Luiz em 2026-12-16, com ajustes** (registrados em `agent_context/CHANGELOG.md`). **Revisado em 2026-12-16** com as recomendações do desenvolvedor amigo do Luiz (modelo no Blender, GSAP ScrollTrigger, Lenis, sequência desmonta/remonta); o design da página será revisto depois do modelo 3D.

## Objetivo
Uma landing page de uma página só que apresenta a Plantea, uma palmilha sob medida (escaneamento do pé pelo celular em casa, modelagem e impressão 3D), a adultos que passam o dia em pé ou correm, e leva o visitante a pedir a palmilha. A promessa é apoio, conforto e ajuste ao pé, nunca tratar ou eliminar dor. Como portfólio, a página demonstra três competências: 3D interativo, performance e copy de conversão.

## Features
1. **Topo (hero):** título, subtítulo, botão "Quero a minha" visível sem rolar no celular, um aviso curto e visível de que é um projeto de portfólio com produto fictício, e o modelo 3D da palmilha. A página abre com uma imagem estática do modelo; o 3D interativo (girar e zoom) substitui a imagem depois, sem travar a abertura.
2. **Modelo 3D da palmilha criado no Blender e exportado em GLB:** o modelo é gerado por um script Python do Blender versionado no repositório (reproduzível), com cada camada como peça 3D independente. Relevo real (arco plantar, concha do calcanhar, espessura variável de 3 mm na frente a 6 mm no calcanhar) e três camadas separáveis (base, amortecimento, cobertura) que acompanham essa curva. Acabamento de produto real (revisão de 2026-12-17): costura na borda da cobertura, perfuração de ventilação no tecido, poros na espuma EVA, colmeia do TPU com profundidade visível de perto e o logotipo gravado no calcanhar.
3. **A palmilha conduz a página inteira (3D Scroll Storytelling):** *(revisto em 2026-12-17; estrutura de seções aprovada pelo Luiz)* a palmilha 3D é o fio condutor da página e acompanha o visitante de seção em seção, girando e mudando de lugar com a rolagem. Sequência: (1) topo: palmilha grande flutuando, que inclina seguindo o cursor; (2) como funciona: uma linha de luz passa pela palmilha e a transforma de nuvem de pontos em produto, enquanto os três passos acendem; (3) personalização: a palmilha de lado muda de forma conforme o uso escolhido (feature 16); (4) por dentro: a tela fica presa enquanto as camadas se separam em cascata, a câmera aproxima de cada camada e do logotipo gravado, com rótulo e texto, e tudo se remonta; (5) mapa de apoio: vista de cima, com as zonas acendendo; (6) para quem é: palmilha menor ao lado, texto acendendo palavra por palavra; (7) especificações: palmilha pequena girando; (8) perguntas frequentes: a palmilha sai de cena; (9) chamada final com o formulário sobre o close gigante da colmeia; (10) rodapé com a palmilha centralizada. Tudo reversível e controlado pela rolagem. Sem vídeo nem sequência de imagens no lugar do modelo real (imagens só no modo sem 3D).
4. **Para quem é:** o contexto de quem passa o dia em pé, corre ou sente desconforto ao caminhar, descrito sem promessa de tratamento e ilustrado com renders ou ilustrações simples criadas no projeto.
5. **Mapa de apoio do pé:** onde a palmilha dá apoio (arco, calcanhar, antepé), com uma explicação curta de cada zona, mostrado na própria palmilha 3D vista de cima, com cada zona acendendo em coral junto do seu texto (no modo sem 3D, render da vista de cima com as zonas). Nunca vira mapa de dores nem associa uma área do pé a uma doença.
6. **Como funciona, em três passos:** escanear o pé pelo celular, a palmilha é modelada e impressa em 3D, e ela chega pelo correio. Contado junto do efeito de escaneamento da feature 3.
7. **Bloco do produto, único:** três atributos curtos, as especificações e a garantia de ajuste, tudo marcado como fictício.
   - Base: TPU impresso em 3D, com arco e concha do calcanhar.
   - Amortecimento: espuma de EVA.
   - Cobertura: tecido respirável.
   - Espessura: 3 mm na frente e 6 mm no calcanhar.
   - Tamanhos: do 34 ao 46.
   - Produção: até 10 dias úteis após o escaneamento.
   - Garantia de ajuste: 60 dias para refazer a palmilha se ela não encaixar bem no pé ou no calçado. É garantia de ajuste, nunca de resultado.
8. **Perguntas frequentes:** respondem às objeções do briefing (preço, "funciona?", "preciso de receita?") e às dúvidas sobre o escaneamento. "Preciso de receita?" tem resposta neutra, sem orientação médica inventada: o projeto é fictício, e dor persistente deve ser avaliada por um profissional de saúde.
9. **Chamada final** "Pronto para a sua?" com o formulário de demonstração na própria seção, sobre o close da colmeia; os botões "Quero a minha" levam até ele.
10. **Formulário de demonstração:** nome, e-mail, tamanho do calçado (34 a 46) e uso (dia a dia, corrida ou trabalho). É validado no navegador e leva à página de obrigado. Junto ao formulário, antes do botão de envio, um aviso diz que o produto é fictício e que nenhum dado é enviado nem guardado.
11. **Página de obrigado:** confirma o pedido de demonstração e oferece a volta à página.
12. **Rodapé:** "Projeto de portfólio, marca e produto fictícios" e o link do portfólio do Luiz (https://github.com/luizisss), definido num único lugar fácil de trocar. Contatos fictícios, só se marcados como tais.
13. **Identidade:** logotipo de texto "Plantea" com um símbolo simples, criado no projeto.
14. **Imagens:** sem fotos de banco. Só renders do próprio modelo 3D, em ângulos, recortes e camadas diferentes, e ilustrações simples criadas no projeto.
15. **Página 404** simples, no mesmo visual, com link para o início.
16. **Personalização:** *(aprovada em 2026-12-17, sugestão do amigo desenvolvedor)* explica o que muda de um pé para outro (altura do arco, profundidade da concha do calcanhar, largura, firmeza da espuma conforme o uso). Três botões de uso (dia a dia, corrida, trabalho) mudam suavemente a forma da palmilha 3D; o texto ao lado diz o que mudou. Marcado como ilustração de projeto fictício, sem promessa de resultado. No modo sem 3D e com movimento reduzido, os botões trocam renders. Não é troca de cor nem de tamanho (continua fora de escopo).

## Fluxo de UX & notas de design
- **Caminho do visitante:** *(estrutura aprovada em 2026-12-17)* chega pelo portfólio, LinkedIn ou GitHub → vê o aviso de portfólio e entende a proposta no topo em até 5 segundos → rola e vê como funciona (escaneamento) → experimenta a personalização → vê as camadas se separando com rótulos → entende onde a palmilha apoia e para quem é → lê as especificações e as perguntas frequentes → clica em "Quero a minha" (no topo, no meio ou no fim) → preenche o formulário na chamada final → página de obrigado. Ordem das seções: faixa de aviso, topo, como funciona, personalização, por dentro, mapa de apoio, para quem é, especificações e garantia, perguntas frequentes, chamada final com formulário, rodapé. Não há seção de manifesto.
- **Ação única:** todos os botões levam ao mesmo formulário. Menu mínimo ou nenhum.
- **Rolagem suave:** rolagem suavizada (Lenis) no computador, ligada ao mesmo relógio da animação; no toque fica a rolagem nativa do aparelho, e com movimento reduzido a suavização é desligada.
- **Design aprovado:** *(2026-12-17)* direção E, síntese de B e D: títulos em Anton com uma palavra em Fraunces itálico coral, texto em DM Sans, roxo profundo #2A1650, névoa #F7F5FB, coral #FF6A3D, verde #1F4D3A; seções do escaneamento, das camadas e do rodapé em fundo roxo. Aprovada pelo Luiz sobre a experiência 3D rodando (`amostras/experiencia-design.html`), depois de mostrada também ao amigo desenvolvedor. A seção "personalização" e a estrutura final das seções ainda são decididas em ajustes/revisao-design-lp; troca de cor e de tamanho no visualizador continua fora de escopo.
- **Comportamento no celular:** o visualizador 3D não prende a rolagem. Arrastar na vertical rola a página; girar o modelo exige um gesto deliberado. A decisão exata de interação fica no SDD.
- **Aparelho lento:** *(revisto em 2026-12-17)* o 3D fica sempre; a página passa para um modo mais leve (menos nitidez, menos efeitos) sem tirar a palmilha nem a coreografia.
- **Sem WebGL ou com falha ao carregar o 3D:** fica a imagem estática do modelo, e a vista explodida vira uma sequência de renders, ou um render com os rótulos, para o conteúdo continuar inteiro.
- **Movimento reduzido:** com `prefers-reduced-motion`, sem animação contínua; a vista explodida aparece já aberta e com rótulos.
- **Tom:** próximo e confiável, com explicação técnica simples, em português do Brasil.
- **Sensação:** confiança, tecnologia e conforto. Tema claro e animações moderadas, com o 3D como atração principal.
- **Referências de estrutura e interação** (sem copiar textos, imagens ou identidade): iyo.ai (vista explodida com rótulos, a referência principal), ethnocare.ca, organimo.com/seamoss, pessemdor.com.br, upstep.com, myfeetid.com, superfeet.com, e páginas de produto da Apple e da Allbirds.
- **Evitar:** excesso de promoção no topo, aparência de loja com muitos produtos e promessa de resolver a dor.

## Requerimentos sistêmicos
- **Desempenho:** Lighthouse de performance 90 ou mais no celular; LCP até 2,5 s, INP até 200 ms e CLS até 0,1. O 3D não entra no LCP (a imagem estática é o LCP). O 3D roda a 60 fps num celular comum; **o SDD define como isso é medido** (aparelho real ou simulação, e em qual trecho da página), para o critério de aceite ser verificável.
- **Acessibilidade:** WCAG 2.2 AA nos pontos essenciais: um `h1`, títulos em ordem, contraste, teclado, `label` em cada campo, erro em texto, `lang="pt-BR"` e respeito ao movimento reduzido. O modelo 3D tem descrição em texto; os rótulos das camadas existem também como texto na página.
- **Compatibilidade:** versões atuais de Chrome, Safari (iOS), Firefox e Edge; larguras de 390, 768, 1024 e 1440 px.
- **LGPD:** o formulário não envia nem guarda dados e não há rastreamento, então não há aviso de cookies. Isso fica explícito no aviso junto ao formulário.
- **Regras do nicho (saúde e dispositivo médico):** sem promessa de cura ou de resultado; sem "aprovado por médicos"; sem antes e depois; nenhum depoimento, nota ou número inventado; sem escassez falsa; sem orientação médica inventada; nenhuma área do pé associada a doença. O aviso de portfólio aparece no topo, junto ao formulário e no rodapé.
- **SEO básico:** título, meta descrição, Open Graph com imagem (um render) e dados estruturados `Organization`. Sem `Product`/`Offer`, porque não há preço.
- **Idioma:** só português.
- **Disponibilidade:** a do Cloudflare. Não há meta de SLA.

## Premissas, restrições e dependências
- **Natureza:** portfólio e estudo. Marca e produto fictícios. A palmilha ortopédica é dispositivo médico para a ANVISA, por isso nada sugere que exista um produto à venda de verdade.
- **Nome da marca:** Plantea (escolha do Luiz). O domínio plantea.com.br está livre e nenhuma marca igual foi encontrada na busca de 2026-12-16; a busca no INPI não foi feita. Pisara foi descartada pela semelhança com a Pisato (pisato.com.br).
- **Hospedagem:** Cloudflare Workers, plano gratuito, na conta do Luiz *(mudou em 2026-12-28; antes, GitHub Pages)*. O caminho base `/plantea/` vale para todos os links e arquivos. O repositório público já existe: https://github.com/luizisss/plantea (remoto `origin`, branch `main`).
- **Custo:** R$ 0 por mês. Nenhum serviço pago. Vale também para o painel *(reforçado pelo Luiz em 2026-12-28: "eu não quero que tenha nenhum custo pra mim")*.
- **Prazo:** sem data fixa.
- **Conteúdo:** textos escritos pelo Claude e aprovados pelo Luiz antes do visual. Especificações e garantia aprovadas pelo Luiz e marcadas como fictícias (feature 7). Imagens só de renders do modelo e ilustrações criadas no projeto.
- **Repositório:** os arquivos de processo (`agent_context/`, `.agents/`) ficam visíveis no repositório público. Commit e push ao fim de cada etapa aprovada; nunca push forçado.
- **Aprovação:** Luiz, nesta conversa.
- Execução: nativo, sem container — decisão do usuário (F2 do briefing).
- Gerenciamento de conteúdo: não, conteúdo fixo — decisão do usuário (F1 do briefing).
- Redefinição de senha: n/a — sem gerenciamento de conteúdo.

## Fora de escopo
- Envio real do formulário, armazenamento de dados, e-mail ou integração com CRM.
- Checkout, pagamento, preço, carrinho, login ou área do cliente.
- Escaneamento real do pé pelo celular (a página só explica o processo).
- Troca de cor e de tamanho no visualizador 3D (fica para depois).
- Botão de WhatsApp, agendamento, mapa, Instagram, blog e avaliações do Google.
- Rastreamento (GA4, pixel) e aviso de cookies.
- Domínio próprio e e-mail profissional.
- Fotos de banco de imagens, vídeo, anúncios pagos e outros idiomas.
- Depoimentos, números e selos (não existem dados reais).
- Orientação médica de qualquer tipo.
- Painel de edição de conteúdo.

## Critérios de release
- **Funcionalidade:** todas as features de 1 a 15 presentes; o modelo 3D com relevo e as três camadas; a vista explodida abre e fecha pela rolagem com os rótulos; todos os botões levam ao formulário; o formulário valida os campos e chega à página de obrigado sem enviar nada; o fluxo de ponta a ponta passa no celular (390) e no computador, com roteiro automatizado; nenhum link quebrado com o caminho base `/plantea/`.
- **Usabilidade:** a proposta se entende no topo; o botão aparece sem rolar no celular; o visualizador não prende a rolagem no celular; as objeções do briefing respondidas; a acessibilidade WCAG 2.2 AA nos pontos essenciais aprovada; o visual aprovado nas quatro larguras, sem nada cortado e sem rolagem lateral; a copy aprovada pelo Luiz e idêntica na página.
- **Confiabilidade:** sem WebGL, ou com falha ao carregar o 3D, a página continua completa com os renders; sem erros no console; nenhuma afirmação sem origem no briefing; aviso de portfólio visível no topo, junto ao formulário e no rodapé; checklist do nicho de saúde aprovado; nenhum `[[PREENCHER]]` visível sem a ciência do Luiz.
- **Desempenho:** Lighthouse de performance 90 ou mais no celular; LCP até 2,5 s, INP até 200 ms e CLS até 0,1; o 3D a 60 fps pelo método de medição definido no SDD; renders em WebP ou AVIF no tamanho certo.
- **Portabilidade & Manutenção:** site estático publicado no Cloudflare Workers pela conta do Luiz; build reproduzível com um comando documentado no README; nenhum segredo no repositório; dependências sem vulnerabilidade grave conhecida; link do portfólio num único lugar; mantido pelo próprio Luiz.

## Segunda fase: painel administrativo (APROVADA pelo Luiz em 2026-12-29)
Escrita em 2026-12-28 e aprovada por voz em 2026-12-29, com o repositório privado do painel no GitHub e testes reais na versão web, com backup antes e restauração depois. Vale para a versão nova; o site da primeira fase segue como está acima até a troca do endereço.

**Objetivo:** o Luiz edita e publica os textos da Plantea em `/admin`, sem mexer em código. É também a primeira integração do Painel Admin Universal com um site que não é a demo dele.

**O que se edita**

| Seção | Campos |
|---|---|
| Topo, Como funciona, Personalização, Camadas, Apoio, Para quem, Chamada | título, parágrafos e textos das etapas ou opções que já existem |
| Especificações e garantia | nome e valor de cada linha; texto da garantia |
| Perguntas | pergunta e resposta; incluir, remover e reordenar |
| Busca e compartilhamento | título e descrição da página |

**O que fica fixo:** cena 3D, modelo, imagens, cores, fontes, animações, ordem das seções, número de etapas e de opções (a cena 3D depende deles), formulário e avisos de portfólio. O painel não pode apagar o aviso de que a marca é fictícia.

**Formulário:** continua de demonstração, sem guardar nem enviar dados.

**Usuários:** só o Luiz, como Administrador.

**Critérios de aceite**
- Editar um texto em `/admin` e publicar muda o site no ar sem nova publicação de código.
- Antes da primeira edição, a página mostra os textos aprovados na primeira fase, palavra por palavra.
- Se o conteúdo publicado não puder ser lido, a página mostra os textos originais em vez de erro.
- Desempenho, acessibilidade, 3D, links e formulário passam nos mesmos testes e metas da primeira fase.
- Nenhum serviço pago é contratado.
