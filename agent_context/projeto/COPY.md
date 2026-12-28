# COPY: LP Plantea (marca fictícia, projeto de portfólio)

Texto de todas as páginas, na ordem de seções aprovada no PRD (Fluxo de UX, 2026-12-17). Tarefas `conteudo/copy-paginas` e `conteudo/revisao-copy`. A página monta este texto sem alteração; se o layout pedir texto mais curto, a mudança volta para cá.

Convenções deste arquivo:
- `*palavra*` = a palavra em Fraunces itálico coral nos títulos (direção E).
- **Origem** em cada seção = de onde vem cada afirmação (PRD, BRIEFING, SDD, `product-marketing.md`).
- `%PORTFOLIO_URL%`, `%BASE%` = marcadores trocados no build (SDD D-03).
- Status: **aprovado pelo Luiz em 2026-12-19 e, já na página montada, em 2026-12-27**. A seção 17 entrou depois da aprovação.

## Diagnóstico (antes de escrever)

- **Público:** adultos de 30 a 60 anos que passam o dia em pé, corredores amadores e quem sente desconforto ao caminhar (BRIEFING B1). Público secundário: recrutadores vindos do portfólio, LinkedIn e GitHub, que precisam entender em segundos que é um projeto fictício.
- **Dor (só para entender o público, nunca para prometer):** pés cansados no fim do dia, palmilha de farmácia que não serve, ida presencial a uma clínica (B2, `product-marketing.md`).
- **Promessa permitida:** apoio, conforto e ajuste ao formato do pé. Nada sobre o fim de uma dor ou de uma condição de saúde (PRD Objetivo, A3).
- **Prova disponível:** só o processo, as camadas no 3D, as especificações e a garantia de ajuste, todos marcados como fictícios. Nenhum número, nota ou relato de cliente (P3, B5).
- **Objeções:** preço; se funciona; se precisa de receita; medo de errar o escaneamento (B3, `product-marketing.md` § Switching Dynamics).
- **Ação única:** "Quero a minha", que leva ao formulário de demonstração (P1).
- **Tom:** próximo e confiável, técnico simples, frases curtas, "você" e "a gente" (B4).
- **Regras do nicho:** lista de expressões proibidas do SDD (Critério "Nicho de saúde") e do BRIEFING B5; nenhuma área do pé ligada a doença; aviso de portfólio no topo, junto ao formulário e no rodapé.

---

## 1. Faixa de aviso (topo da página, fixa)

**Origem:** PRD F1, BRIEFING P3.4.

> Projeto de portfólio. A Plantea é uma marca fictícia e nada aqui está à venda.

## 2. Cabeçalho

- Logotipo (nome acessível): **Plantea, início**
- Link do cabeçalho: **Quero a minha**

Menu de seções (opcional; o PRD pede menu mínimo ou nenhum). Rótulos curtos, se o menu ficar:
Início · Como funciona · Uso · Camadas · Apoio · Para quem · Ficha · Dúvidas · Pedir

## 3. Topo

**Origem:** PRD F1, Objetivo; BRIEFING A6, A7.

- **h1:** Feita a partir do seu *pé.*
- **Subtítulo:** Você escaneia o pé com o celular, em casa. A gente modela a palmilha nas suas medidas e imprime em 3D.
- **Botão:** Quero a minha →
- **Aviso de portfólio (junto ao botão):** Produto fictício, criado para um projeto de portfólio.
- **Aviso sem 3D:** A visualização 3D não está disponível neste navegador. Todo o conteúdo continua abaixo.
- **Botões do visualizador (SDD D-06):** Aproximar · Afastar · Voltar à posição inicial
- **Texto alternativo da imagem estática do topo:** Palmilha Plantea vista em ângulo, com o arco do lado de dentro e a concha em volta do calcanhar.

## 4. Como funciona

**Origem:** PRD F6 (ordem dos passos), BRIEFING A6, A9; processo UFSC (BRIEFING § Pesquisa: escaneamento → nuvem de pontos → modelo → impressão).

- **Rótulo da seção:** Como funciona

| Passo | Título | Texto |
|---|---|---|
| 01 | *Escaneie* o pé | Com o celular, em casa. As imagens viram uma nuvem de pontos com a forma do seu pé. |
| 02 | A gente *modela* e imprime | Os pontos viram o desenho da sua sola: arco, calcanhar e largura. A base sai da impressora 3D com esse relevo. |
| 03 | *Chega* pelo correio | A palmilha é enviada para a sua casa, em qualquer lugar do Brasil. |

## 5. Personalização

**Origem:** PRD F16; SDD contrato do GLB (alvos `uso_corrida` e `uso_trabalho`; dia a dia é a forma base).

- **Rótulo da seção:** Personalização
- **h2:** Muda com o seu *uso*
- **Texto:** Cada pé pede um ajuste: a altura do arco, a profundidade da concha do calcanhar, a largura da frente e a firmeza da espuma. Escolha um uso e veja a palmilha mudar.
- **Botões (grupo "Escolha um uso"):** Dia a dia · Corrida · Trabalho

| Botão | O que muda (texto que aparece ao lado) |
|---|---|
| Dia a dia | A forma de partida. Arco, concha e largura seguem o escaneamento do seu pé, sem ajuste extra. |
| Corrida | O arco fica mais alto e a concha do calcanhar, mais funda. A espuma fica mais firme e mais fina na frente. |
| Trabalho | A frente fica mais larga e a espuma, mais grossa, para as horas em pé. |

- **Nota fixa abaixo dos botões:** Ilustração de um produto fictício. As formas mostram o tipo de ajuste, sem promessa de resultado.
- **Texto alternativo dos renders (modo sem 3D):** Palmilha vista de lado na forma para dia a dia. / Palmilha vista de lado na forma para corrida, com arco mais alto. / Palmilha vista de lado na forma para trabalho, com a frente mais larga.

## 6. Por dentro (camadas e logotipo)

**Origem:** PRD F2, F7; SDD Linguagem ubíqua (Camada, Relevo), D-04 (acabamento).

Etapas da vista explodida, na ordem da rolagem:

| Etapa | Rótulo pequeno | Título | Texto |
|---|---|---|---|
| abertura | Por dentro | Três camadas, um *só* pé | Cada camada tem uma função. Role para ver cada uma de perto. |
| cobertura | Camada 1 · Tecido | *Cobertura* | Tecido respirável e perfurado, com costura na borda. É a parte que encosta no pé. |
| logotipo | No calcanhar | Gravada no *tecido* | A marca Plantea fica em baixo-relevo, gravada na cobertura do calcanhar. |
| amortecimento | Camada 2 · EVA | *Amortecimento* | Espuma de EVA leve, com poros, que amortece cada passo. |
| base | Camada 3 · TPU | *Base* em colmeia | TPU impresso em 3D, com o arco e a concha do calcanhar no desenho da sua sola. |
| remonta | Montada | Juntas, viram a *sua* | De 3 mm na frente a 6 mm no calcanhar. |

**Rótulos das camadas** (lista `<ol>` única, presa às camadas no 3D e em texto no modo sem 3D; SDD § Rótulos das camadas):
1. **Cobertura**: tecido respirável e perfurado, a parte que encosta no pé.
2. **Amortecimento**: espuma de EVA que amortece cada passo.
3. **Base**: TPU impresso em 3D, com arco e concha do calcanhar.

Nome acessível da lista: Camadas da palmilha.

## 7. Mapa de apoio

**Origem:** PRD F5; SDD Linguagem ubíqua (Mapa de apoio, Relevo), Critério F5; `product-marketing.md` § Glossary.

- **Rótulo da seção:** Mapa de apoio
- **h2:** Onde ela *apoia*
- **Texto:** Três zonas da palmilha seguem o formato do seu pé.

| Zona | Texto |
|---|---|
| Arco | Acompanha a curva do lado de dentro do pé, no meio da sola. |
| Calcanhar | A concha levanta a borda e envolve o calcanhar. |
| Antepé | Na frente, a palmilha fica mais fina, com 3 mm, e segue a largura do seu pé. |

- **Texto alternativo do render (modo sem 3D):** Palmilha vista de cima com três zonas em destaque: arco, calcanhar e antepé.

## 8. Para quem é

**Origem:** PRD F4, BRIEFING B1, `product-marketing.md` § Use cases.

- **h2:** Para quem *vive* de pé

| Cartão | Texto |
|---|---|
| Passa o dia em pé | Balcão, sala de aula, plantão. Uma palmilha no formato do seu pé acompanha o turno inteiro. |
| Corre ou treina | Espuma de EVA para amortecer as passadas, sobre uma base que segue o desenho da sua sola. |
| Sente desconforto ao caminhar | Uma palmilha sob medida pode deixar o dia mais confortável. Não substitui a avaliação de um profissional de saúde. |

**Frase que acende palavra por palavra:**

> Nenhum pé é igual ao outro. Por isso a palmilha começa pelo seu: cada curva vem do escaneamento e cada camada tem uma função.

## 9. Especificações e garantia

**Origem:** PRD F7 e BRIEFING P3.1 (texto das especificações copiado sem mudança), P3.2.

- **Rótulo da seção:** Ficha técnica
- **h2:** Especificações e *garantia*
- **Marcação visível:** Dados fictícios, de um produto criado para portfólio.

**Três atributos:**
- **Do seu pé.** Feita a partir do escaneamento, não de uma numeração padrão.
- **Em camadas.** Base, amortecimento e cobertura, cada uma com uma função.
- **Em casa.** Escaneamento pelo celular e entrega pelo correio.

**Especificações (exatamente como aprovadas):**

| Item | Valor |
|---|---|
| Base | TPU impresso em 3D, com arco e concha do calcanhar. |
| Amortecimento | Espuma de EVA. |
| Cobertura | Tecido respirável. |
| Espessura | 3 mm na frente e 6 mm no calcanhar. |
| Tamanhos | Do 34 ao 46. |
| Produção | Até 10 dias úteis após o escaneamento. |
| Garantia de ajuste | 60 dias para refazer a palmilha se ela não encaixar bem no pé ou no calçado. |

- **Nota da garantia:** É garantia de ajuste, nunca de resultado.

## 10. Perguntas frequentes

**Origem:** PRD F8, BRIEFING B3, P3.3, G2; `product-marketing.md` § Objections e § Switching Dynamics.

- **h2:** Perguntas *frequentes*

**Quanto custa?**
A Plantea é uma marca fictícia, então não tem preço. Este site é um projeto de portfólio: nada é vendido nem cobrado. Para ver como seria o pedido, use o formulário de demonstração no fim da página.

**A palmilha funciona para mim?**
Ela é feita a partir do escaneamento do seu pé, com arco, concha do calcanhar e três camadas. O compromisso é com o ajuste: se em 60 dias ela não encaixar bem no pé ou no calçado, a palmilha é refeita. A página não promete nenhum resultado de saúde.

**Preciso de receita?**
Este é um projeto fictício e a página não dá orientação médica. Dor persistente deve ser avaliada por um profissional de saúde.

**Como é o escaneamento?**
Você usa a câmera do celular, em casa. As imagens viram uma nuvem de pontos e depois um modelo 3D do seu pé, e é desse modelo que a palmilha sai. Nesta demonstração não há escaneamento de verdade: a página só mostra o processo.

**E se eu errar o escaneamento?**
A garantia de ajuste cobre esse caso. Se a palmilha não encaixar bem, você tem 60 dias para pedir que ela seja refeita.

**Preciso ir a uma clínica?**
Não. O escaneamento é feito pelo celular, em casa, e a palmilha chega pelo correio.

**Quanto tempo leva?**
A produção leva até 10 dias úteis depois do escaneamento. Depois disso, a palmilha segue pelo correio.

**Quais tamanhos existem?**
Do 34 ao 46.

## 11. Chamada final com formulário

**Origem:** PRD F9, F10; SDD D-12 e Contratos § Formulário; BRIEFING E1, P3.4.

- **h2:** Pronto para a *sua*?
- **Texto:** Peça uma demonstração. É um projeto de portfólio: nada é enviado nem cobrado.

**Campos** (rótulo exato do `<label>` ou da `<legend>`):

| Campo (`id`) | Rótulo | Ajuda / opções |
|---|---|---|
| `pedido-nome` | Nome | |
| `pedido-email` | E-mail | |
| `pedido-tamanho` | Tamanho do calçado | Primeira opção, vazia: "Escolha"; depois 34, 35, … 46 |
| `pedido-uso` (grupo) | Para que você vai usar? | Dia a dia · Corrida · Trabalho |

**Aviso antes do botão de envio:**
> A Plantea é um produto fictício, de um projeto de portfólio. Este formulário não envia nem guarda nenhum dado: ao confirmar, você só vê a página de obrigado.

**Botão de envio:** Pedir demonstração

**Mensagens de erro** (uma por regra do contrato):

| Campo | Regra | Mensagem |
|---|---|---|
| Nome | vazio | Escreva seu nome. |
| Nome | menos de 2 ou mais de 80 caracteres | O nome precisa ter entre 2 e 80 caracteres. |
| E-mail | vazio | Escreva seu e-mail. |
| E-mail | formato inválido | Confira o e-mail. Ele precisa ter o formato nome@exemplo.com. |
| Tamanho | nenhum escolhido | Escolha o tamanho do calçado, do 34 ao 46. |
| Uso | nenhum escolhido | Escolha para que você vai usar a palmilha. |

**Resumo de erros** (anunciado ao enviar com erro, opcional): Confira os campos marcados antes de continuar.

## 12. Rodapé

**Origem:** PRD F12, BRIEFING C4, C5.

- Logotipo: Plantea
- **Aviso:** Projeto de portfólio, marca e produto fictícios.
- **Link:** Ver o portfólio → `%PORTFOLIO_URL%`

## 13. Página de obrigado (`obrigado/`)

**Origem:** PRD F11; SDD Critério F11, D-16 (`noindex`).

- **`<title>`:** Pedido de demonstração feito | Plantea (projeto de portfólio)
- **h1:** Pedido de demonstração *feito.*
- **Texto:** Se a Plantea existisse, o próximo passo seria escanear o seu pé pelo celular. Como este é um projeto de portfólio com produto fictício, nenhum dado foi enviado nem guardado.
- **Link principal:** Voltar para a página → `%BASE%`
- **Link secundário:** Ver o portfólio → `%PORTFOLIO_URL%`

## 14. Página 404

**Origem:** PRD F15; SDD Critério F15, D-16 (`noindex`).

- **`<title>`:** Página não encontrada | Plantea (projeto de portfólio)
- **h1:** Esta página não *existe.*
- **Texto:** O endereço pode ter mudado ou estar digitado errado.
- **Link:** Voltar para o início → `/plantea/`
- **Aviso no rodapé:** Projeto de portfólio, marca e produto fictícios.

## 15. Título, meta descrição e Open Graph (`index.html`)

**Origem:** PRD SEO básico; SDD D-16, contrato `site.config.js`.

- **`<title>` (`titulo`):** Plantea: palmilha sob medida impressa em 3D (projeto de portfólio)
- **Meta descrição (`descricao`, 143 caracteres):** Plantea é uma palmilha sob medida fictícia: escaneamento do pé pelo celular, modelagem e impressão 3D. Projeto de portfólio com experiência 3D.
- **`og:title`:** igual ao `<title>`
- **`og:description`:** igual à meta descrição
- **Texto alternativo da imagem do Open Graph:** Palmilha Plantea em 3D com as três camadas separadas.
- **JSON-LD `Organization.description`:** Marca fictícia criada para um projeto de portfólio. Nada é vendido.

## 16. Descrição em texto do modelo 3D (`aria-label` do canvas)

**Origem:** PRD Acessibilidade, F2; SDD § Rótulos das camadas.

> Palmilha Plantea em 3D. Tem arco do lado de dentro, concha em volta do calcanhar e três camadas: base de TPU impressa em 3D, em colmeia, amortecimento de espuma de EVA e cobertura de tecido respirável, com o logotipo gravado no calcanhar.

---

## 17. Tela de carregamento (`index.html`)

**Origem:** pedido do Luiz em 2026-12-27.

> Plantea
>
> Carregando a palmilha em 3D

---

## Revisão

Tarefa `conteudo/revisao-copy`, 2026-12-19. Revisão de editor (clareza, termos, tom, tamanho, ortografia) sobre o rascunho de `copy-paginas`, que já partia dos textos provisórios de `amostras/experiencia-design.html`.

**Mudanças em relação à amostra (feitas na escrita e mantidas na revisão):**
1. Como funciona: os passos passam a ser escanear / modelar e imprimir / chegar pelo correio, na ordem do Critério F6. A amostra tinha escanear / modelar / imprimir e deixava o correio dentro do terceiro passo. Os identificadores `data-etapa` da amostra (`escaneie`, `modela`, `imprime`) precisam acompanhar na página.
2. "As fotos viram milhares de pontos" virou "As imagens viram uma nuvem de pontos": "milhares" era um número sem origem e "fotografa o pé em volta" descrevia um método de escaneamento que o briefing não define.
3. Logotipo: "Gravada, não impressa" e "não descasca com o uso" saíram (durabilidade sem origem). Fica só o que o PRD diz: gravado em baixo-relevo no calcanhar.
4. Amortecimento: "absorve parte do impacto de cada passo" virou "amortece cada passo", a função que o PRD dá à camada.
5. Base: "firme no arco e no calcanhar, leve no resto" virou "com o arco e a concha do calcanhar no desenho da sua sola" (firmeza por zona não está no PRD).
6. Corrida, no "para quem é": "uma base que não perde a forma com o uso" virou "uma base que segue o desenho da sua sola" (durabilidade sem origem).
7. Manifesto: a seção saiu (PRD, sem manifesto). A frase virou a que acende palavra por palavra em "para quem é", mais curta e sem "do primeiro ao último passo do dia".

**Mudanças da revisão sobre o rascunho:**
8. Chamada final: saiu "Leva menos de um minuto" (tempo sem medição). Volta a frase da amostra: "É um projeto de portfólio: nada é enviado nem cobrado."
9. Termos unificados: sempre "espuma de EVA" (não "espuma EVA" nem "EVA" solto no texto corrido; nos rótulos pequenos "Camada 2 · EVA" fica), "concha do calcanhar", "nuvem de pontos", "garantia de ajuste", "página de obrigado", "produto fictício" / "marca fictícia".
10. Título de especificações: "O que vai na *sua*" virou "Especificações e *garantia*". "*sua*" já é a palavra coral de "Juntas, viram a sua" e de "Pronto para a sua?"; três vezes cansava, e o novo título diz o que a seção entrega.
11. FAQ "E se eu errar o escaneamento?": a resposta deixava ambíguo se 60 dias era o prazo para pedir ou para refazer. Agora: "você tem 60 dias para pedir que ela seja refeita", como no PRD.
12. FAQ "funciona?": "não promete resultado de saúde" virou "não promete nenhum resultado de saúde", para não soar como restrição de letra miúda.
13. Rótulo da cobertura: "tecido respirável, perfurado, que encosta no pé" virou "tecido respirável e perfurado, a parte que encosta no pé" (vírgulas em sequência atrapalhavam a leitura sobre o 3D).
14. Descrição do canvas: "TPU impresso em colmeia" virou "TPU impressa em 3D, em colmeia" (concordância com "base" e o "3D" que faltava).
15. Títulos de aba de obrigado e 404 no mesmo padrão: "Assunto | Plantea (projeto de portfólio)". O `<title>` da página principal usa dois-pontos em vez do travessão do `site.config.js` atual (`Plantea — palmilha sob medida (projeto de portfólio)`): trocar o valor lá quando a página for montada.
16. Mensagens de erro reescritas a partir do contrato do SDD: "entre 2 e 80 letras" virou "caracteres" (a regra conta caracteres, inclusive espaços do meio); o erro de e-mail ficou em duas frases curtas; tamanho e uso dizem o que escolher. O comportamento do contrato não muda, só o texto; `src/js/formulario.js` e os testes devem usar exatamente estas mensagens.
17. Meta descrição medida: 143 caracteres (cabe no limite de cerca de 155 do resultado de busca).
18. Tamanho para o layout da amostra: títulos de etapa com 2 a 4 palavras, como na amostra; textos de etapa com até 25 palavras; cartões com até 2 frases; respostas do FAQ com até 4 frases.
19. Ortografia e pontuação conferidas: sem travessão como pontuação de efeito, sem ponto de exclamação, sem jargão de marketing.

**Verificação:** a busca de expressões proibidas do SDD (Critério "Nicho de saúde", mesmo comando do critério de pronto de `copy-paginas`) roda sem achado neste arquivo. Nenhum `[[PREENCHER]]`: todos os dados usados existem no PRD, no BRIEFING ou no SDD; onde não havia dado (como o escaneamento é feito em detalhe, prazo do correio, preço), o texto não afirma nada.
