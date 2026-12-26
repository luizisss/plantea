# Relatório de qualidade — Plantea (2026-12-26)

**O site ainda não passou no portão final.** Faltam uma decisão do Luiz sobre o desempenho, a aprovação do design e três verificações que dependem de uma skill ausente nesta máquina.

| Portão | Resultado | Relatório |
|---|---|---|
| Testes ponta a ponta (Chromium, Firefox, WebKit) | aprovado | [ponta-a-ponta.md](ponta-a-ponta.md) |
| Acessibilidade WCAG 2.2 AA | aprovado, 2 defeitos corrigidos | [acessibilidade.md](acessibilidade.md) |
| 60 fps | aprovado na simulação; falta um celular real | [desempenho.md](desempenho.md) |
| Lighthouse | **reprovado**: performance 70 e TBT de 3.216 ms; LCP e CLS aprovados | [desempenho.md](desempenho.md) |
| Visual nas quatro larguras | conferido a olho, 1 defeito corrigido, 4 pontos de design abertos | [visual.md](visual.md) |
| Copy e nicho de saúde | aprovado; `copy-lint.mjs` não rodado | [copy-e-nicho.md](copy-e-nicho.md) |
| SEO | aprovado | [seo.md](seo.md) |
| Dependências e segredos | aprovado | [dependencias.md](dependencias.md) |
| `gate.mjs` (portão final) | **não rodado** | — |

## O que falta para fechar

1. **Desempenho:** o Luiz escolhe entre aceitar a exceção e iniciar o 3D só na primeira interação.
2. **Design:** o Luiz aprova a página ou pede ajustes. Os pontos a olhar estão em [visual.md](visual.md).
3. **Skill `design-taste-frontend`:** instalar nesta máquina para rodar `gate.mjs`, `consistency.mjs` e `copy-lint.mjs`, ou o Luiz dispensar os três.
4. **Celular real:** abrir a página com `?quadros` e anotar o modelo e os valores do topo e da vista explodida.
