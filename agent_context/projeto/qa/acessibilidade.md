# QA — acessibilidade (2026-12-27)

Tarefa `qualidade/portao-acessibilidade`. Comando: `npm run test:acessibilidade`, no Chromium, contra o build servido em `/plantea/`.

## Resultado: aprovado, 21 de 21 testes

axe 4.14 (WCAG 2.0, 2.1 e 2.2, níveis A e AA) sem violação na página principal, em `obrigado/` e na 404, em 1440 e 390 px. A principal também foi medida com o 3D ligado, com as perguntas abertas e com o formulário em erro.

## Teclado e estrutura

| Item | Resultado |
|---|---|
| Tab passa por todos os controles, na ordem do HTML | ok nas três páginas |
| Foco visível e dentro da tela | ok, depois da correção abaixo |
| Foco sem ficar atrás da faixa de aviso (Shift+Tab, 390 px) | ok, depois da correção abaixo |
| Perguntas frequentes com Enter; usos da personalização com Espaço | ok |
| Um `h1` por página, títulos sem pular nível, `lang="pt-BR"` | ok |
| Canvas com `role="img"` e descrição; três camadas com rótulo em texto | ok |
| Botões de zoom | não se aplica: o visualizador não tem zoom (CHANGELOG, 2026-12-19) |

## Defeitos encontrados e corrigidos

- **Anel de foco fraco.** O coral dava 2,85:1 no branco e 2,41:1 no lilás; o mínimo é 3:1. Agora o anel tem dois tons, roxo e branco, e aparece em todos os fundos.
- **Foco atrás da faixa de aviso.** A faixa fica presa no topo e cobria o controle ao voltar pela página. Os controles agora param abaixo dela (`scroll-margin-top`).
- **Foco fora da tela durante a rolagem suave** (2026-12-27). Num salto longo pelo Tab, o foco levava até 1 s para aparecer. No teclado a rolagem agora é imediata; no clique ela continua suave. O teste antigo usava movimento reduzido e não via isso; há um novo com movimento normal e 3D ligado.

## Limites

- O axe não mede contraste sobre pseudoelemento, e o fundo das seções coloridas é um. O teste aplica a mesma cor na própria seção, só durante a medição.
- O contraste do texto no momento em que passa sobre a palmilha 3D não é medido.
- Os botões de uso do formulário são três paradas de Tab, sem setas, porque não têm `name` (SDD, D-12).
- Não houve teste com leitor de tela real (NVDA, VoiceOver ou TalkBack).
