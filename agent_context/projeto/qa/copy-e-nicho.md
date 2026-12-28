# QA — copy e nicho de saúde (2026-12-27)

Tarefa `qualidade/portao-visual-copy-e-nicho`, sobre o HTML final das três páginas.

## Resultado: aprovado

O Luiz leu a página e aprovou a copy em 2026-12-27.

- **Copy:** em 2026-12-26, os 130 blocos de texto do HTML (113 na principal, 9 em `obrigado/`, 8 na 404) estão no `COPY.md`. A comparação ignora pontuação e maiúsculas. Nenhum travessão. Em 2026-12-27 entrou um texto novo, o da tela de carregamento, também registrado no `COPY.md`.
- **Expressões proibidas:** a busca do plano (cura, tratar, eliminar a dor, garantia de resultado e as demais) não achou nada.
- **Avisos de portfólio:** presentes no topo, junto ao formulário e no rodapé (`fluxo-e-links.test.mjs`).
- **Cuidado com saúde:** o cartão de desconforto diz que a palmilha não substitui a avaliação de um profissional, e a garantia é de ajuste, nunca de resultado.
- **Checklist de saúde da fábrica (`08-lgpd-e-nichos.md`):** sem promessa de cura ou resultado, sem antes e depois, sem depoimento, sem preço. Registro profissional não se aplica: a marca é fictícia e não oferece atendimento.
- **Dados pessoais:** o formulário não envia nem guarda nada (`formulario.test.mjs`).

## `copy-lint.mjs` (skill `design-taste-frontend`)

2 FAIL e 4 WARN, sem mudança na página:

- Os 2 FAIL são a falta de `.taste-skill/copy.md`, arquivo do processo da própria skill. Aqui a copy vive no `COPY.md`.
- Os 4 WARN são a linha curta acima de quatro títulos (Personalização, Por dentro, Mapa de apoio, Ficha técnica), que faz parte da copy aprovada.
