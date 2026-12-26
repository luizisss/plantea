# QA — dependências e segredos (2026-12-26)

Tarefa `qualidade/auditoria-dependencias`. Resultado: aprovado.

- `npm audit --omit=dev --audit-level=high`: código 0, nenhuma vulnerabilidade. Com as dependências de desenvolvimento, também nenhuma.
- Segredos: busca por padrões de chave, token, senha e chave privada em todo o histórico do git, sem achado. Nenhum `.env`, `.pem` ou `.key` foi versionado.
- Versões novas disponíveis, sem urgência: lenis 1.3.32, vite 8.4.6, playwright-core 1.66.1 e three 0.188.0. O three fica em 0.187 até haver motivo, porque trocar a versão exige rever a cena.
- `@axe-core/playwright` e `lighthouse` entraram só como dependências de desenvolvimento e não vão para o site.
