# QA — copy e nicho de saúde (2026-12-26)

Tarefa `qualidade/portao-visual-copy-e-nicho`, sobre o HTML final das três páginas.

## Resultado: aprovado, com um item não verificado

- **Copy:** os 130 blocos de texto do HTML (113 na principal, 9 em `obrigado/`, 8 na 404) estão no `COPY.md`. A comparação ignora pontuação e maiúsculas. Nenhum travessão.
- **Expressões proibidas:** a busca do plano (cura, tratar, eliminar a dor, garantia de resultado e as demais) não achou nada.
- **Avisos de portfólio:** presentes no topo, junto ao formulário e no rodapé (`fluxo-e-links.test.mjs`).
- **Cuidado com saúde:** o cartão de desconforto diz que a palmilha não substitui a avaliação de um profissional, e a garantia é de ajuste, nunca de resultado.
- **Checklist de saúde da fábrica (`08-lgpd-e-nichos.md`):** sem promessa de cura ou resultado, sem antes e depois, sem depoimento, sem preço. Registro profissional não se aplica: a marca é fictícia e não oferece atendimento.
- **Dados pessoais:** o formulário não envia nem guarda nada (`formulario.test.mjs`).

## Não verificado

- `copy-lint.mjs`: a skill `design-taste-frontend` não está nesta máquina.
