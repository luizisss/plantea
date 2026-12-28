# Relatório de qualidade — Plantea (2026-12-28)

**O site está publicado, com duas exceções aceitas.**

| Portão | Resultado | Relatório |
|---|---|---|
| Testes ponta a ponta (Chromium, Firefox, WebKit) | aprovado | [ponta-a-ponta.md](ponta-a-ponta.md) |
| Acessibilidade WCAG 2.2 AA | aprovado, 3 defeitos corrigidos | [acessibilidade.md](acessibilidade.md) |
| 60 fps | aprovado na simulação; 59 fps no celular do Luiz, segundo ele | [desempenho.md](desempenho.md) |
| Lighthouse | aprovado: performance 98, TBT de 136 ms; rodadas isoladas ainda oscilam | [desempenho.md](desempenho.md) |
| Visual | aprovado pelo Luiz; **`consistency.mjs` com FAIL de estilo** | [visual.md](visual.md) |
| Copy e nicho de saúde | aprovado pelo Luiz | [copy-e-nicho.md](copy-e-nicho.md) |
| SEO | aprovado em 2026-12-26 | [seo.md](seo.md) |
| Dependências e segredos | aprovado em 2026-12-26 | [dependencias.md](dependencias.md) |
| Arquivos sensíveis (Semgrep, regras do `alteracao-sensivel`) | rodou em 82 arquivos, sem erro; único aviso é o `pages.yml` ser um arquivo de pipeline, revisto à mão | abaixo |
| `gate.mjs` (portão final) | **não se aplica** (`GATE: OFF`) | abaixo |

## Exceções

Decididas pelo orquestrador, porque o Luiz pediu para aplicar o que fosse melhor para o projeto. Ele pode reabrir qualquer uma.

1. **FAIL de estilo no `consistency.mjs`.** Atender significaria refazer o design e a copy aprovados. Ele também só foi rodado sem o 3D, em 1440 e 390 px.
2. **`gate.mjs`.** Só avalia página começada pelo processo da própria skill, e esta não foi.

## Falta, sem impedir a publicação

- Leitor de tela real.
