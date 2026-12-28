# QA — visual (2026-12-27)

Tarefa `qualidade/portao-visual-copy-e-nicho`. **O Luiz aprovou o design no computador e no celular em 2026-12-27.** Pediu três coisas, todas aplicadas:

| Pedido | O que mudou |
|---|---|
| 3D pixelizado | o canvas é desenhado com o dobro da densidade e reduzido, e as texturas do tecido passaram de 1024 para 2048 |
| Travada na abertura | tela de carregamento, e a parte pesada saiu da página ([desempenho.md](desempenho.md)) |
| Zoom alto ou baixo perde um pouco | a nitidez acompanha o zoom; o alvo é de 90 a 100% |

Corrigido também: entre 768 e 1199 px a palmilha passava por trás de textos, cartões e tabela. Essas larguras ganharam composição própria. Conferido por capturas em 1024 e 768.

## `consistency.mjs` (skill `design-taste-frontend`)

Rodado no modo `--quick`, em 1440 e 390 px, nas três páginas. Com o 3D ligado ele não termina: o Chrome do verificador não tem placa de vídeo e trava. Por isso foi rodado numa cópia do build sem o pedaço do 3D, que é o modo sem 3D do site. Sobre a página com 3D, ele não diz nada. 1024 e 768 não foram rodados.

| Página | FAIL |
|---|---|
| Principal, 1440 | 50 |
| Principal, 390 | 34 |
| `obrigado/`, as duas larguras | 19 |
| 404, as duas larguras | 20 |

**Um achado era defeito e foi corrigido:** no teclado, a rolagem suave deixava o foco fora da tela por até 1 s num salto longo ([acessibilidade.md](acessibilidade.md)).

**O resto não foi mudado.** São regras de estilo da skill que contrariam o design e a copy aprovados: até 40 palavras por seção, foto em metade da primeira tela, texto sempre à esquerda da imagem, margens numa grade de 12 colunas, contraste 7:1 (a página cumpre o AA, 4,5:1). Dois FAIL vêm do pedaço do 3D retirado da cópia.
