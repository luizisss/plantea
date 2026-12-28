# Proposta da segunda fase: painel administrativo

Situação: opção A escolhida pelo Luiz em 2026-12-28, com custo zero e sem o GitHub Pages. O R2 cobra o que passar da cota grátis, então a revisão do SDD precisa resolver o painel sem esse risco. Nada foi construído, e PRD e SDD não mudaram.

## O que muda

Hoje a Plantea é um site estático no GitHub Pages. O Painel Admin Universal precisa de servidor e banco: roda em Astro no Cloudflare Workers, com Neon e R2. O GitHub Pages não roda isso, então ter painel significa mudar a hospedagem. Os pacotes do painel também só existem dentro do repositório dele; pelo `docs/INSTALAR.md` de lá, um projeto novo entra como pasta em `apps/`.

## Opções

| | A. Plantea dentro do painel (recomendada) | B. Site como está, painel à parte | C. Sem painel |
|---|---|---|---|
| Como fica | Versão nova no Cloudflare, com `/admin` | O painel guarda os textos e manda reconstruir o site no GitHub Pages | Fica como está |
| Trabalho | Levar a página para Astro e definir os campos | Criar no painel uma forma de publicar que ele não tem | Nenhum |
| Risco | Refazer os testes do 3D e do desempenho na hospedagem nova | Código só para este site | Nenhum |

A opção A usa o painel como foi feito e serve de primeira integração real dele.

## Escopo sugerido para a opção A

- Editáveis: textos das seções, perguntas frequentes, especificações, título e descrição para busca.
- Fixos: cena 3D, layout, cores e animações, porque o design está aprovado.
- Formulário continua de demonstração, sem guardar dados. Guardar pedidos traria obrigações de LGPD a um produto fictício.
- O endereço do GitHub Pages continua no ar até o Luiz aprovar a versão nova.

## O que o Luiz decide

1. Opção A, B ou C.
2. Na A ou B: o formulário continua de demonstração?
3. Na A: no fim, o endereço do GitHub Pages sai do ar ou fica?

Com as respostas: revisão do PRD (o painel está em "Fora de escopo") e do SDD, aprovação e só então construção. Custos de Cloudflare e Neon serão consultados na revisão do SDD.
