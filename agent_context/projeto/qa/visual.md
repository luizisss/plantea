# QA — visual (2026-12-26)

Tarefa `qualidade/portao-visual-copy-e-nicho`. O `consistency.mjs` **não foi rodado**: a skill `design-taste-frontend` não está nesta máquina. No lugar dele, conferência a olho de capturas das três páginas em 1440, 1024, 768 e 390 px, com o 3D ligado, uma captura no início de cada seção.

## Corrigido

- Rodapé da página principal encostado nas bordas em 768 e 1024 px. Agora usa a mesma margem das outras seções, e o teste de larguras confere.

## Para a aprovação do design (Luiz)

Nada disto impede ler ou usar a página, mas pede uma decisão de design:

| Largura | Seção | O que acontece |
|---|---|---|
| 1024 e 768 | Para quem vive de pé | a palmilha fica quase toda atrás dos cartões, e a sombra passa sobre a frase abaixo deles |
| 768 | Especificações | a palmilha fica atrás da tabela e sobra um espaço vazio acima dela |
| 768 | Três camadas | na entrada da seção, a palmilha passa por trás do título |
| 1024 e 768 | Como funciona | a nuvem de pontos passa por trás do cartão do passo |

Continuam abertos os pontos de celular registrados no CHANGELOG em 2026-12-19.
