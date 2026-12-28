# Relatório de qualidade — Plantea (2026-12-27)

**O site está pronto para publicar, com três exceções aceitas.** Publicar depende do "pode publicar" do Luiz.

| Portão | Resultado | Relatório |
|---|---|---|
| Testes ponta a ponta (Chromium, Firefox, WebKit) | aprovado | [ponta-a-ponta.md](ponta-a-ponta.md) |
| Acessibilidade WCAG 2.2 AA | aprovado, 3 defeitos corrigidos | [acessibilidade.md](acessibilidade.md) |
| 60 fps | aprovado na simulação; falta um celular real | [desempenho.md](desempenho.md) |
| Lighthouse | performance 92, LCP e CLS aprovados; **TBT de 307 ms reprovado** (limite de 200) | [desempenho.md](desempenho.md) |
| Visual | aprovado pelo Luiz; **`consistency.mjs` com FAIL de estilo** | [visual.md](visual.md) |
| Copy e nicho de saúde | aprovado pelo Luiz | [copy-e-nicho.md](copy-e-nicho.md) |
| SEO | aprovado em 2026-12-26 | [seo.md](seo.md) |
| Dependências e segredos | aprovado em 2026-12-26 | [dependencias.md](dependencias.md) |
| `gate.mjs` (portão final) | **não se aplica** (`GATE: OFF`) | abaixo |

## Exceções

Decididas pelo orquestrador, porque o Luiz pediu para aplicar o que fosse melhor para o projeto. Ele pode reabrir qualquer uma.

1. **TBT acima do limite.** Caiu de 3.216 para 307 ms. Baixar mais exigiria iniciar o 3D só na primeira interação.
2. **FAIL de estilo no `consistency.mjs`.** Atender significaria refazer o design e a copy aprovados. Ele também só foi rodado sem o 3D, em 1440 e 390 px.
3. **`gate.mjs`.** Só avalia página começada pelo processo da própria skill, e esta não foi.

## Falta, sem impedir a publicação

- Celular real: abrir a página com `?quadros` e anotar o modelo e os valores do topo e da vista explodida.
- Leitor de tela real.
