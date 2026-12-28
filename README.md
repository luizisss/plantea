# Plantea

**No ar:** https://luizisss.github.io/plantea/

## Objetivo do projeto

Landing page da Plantea, uma palmilha sob medida impressa em 3D, com o modelo 3D acompanhando a rolagem. É um projeto de portfólio: a marca e o produto são fictícios, nada está à venda e o formulário não envia nem guarda dados. Requisitos em [agent_context/PRD.md](agent_context/PRD.md).

## Stack

| Peça | Tecnologia |
|---|---|
| Página | HTML, CSS e JavaScript, com Vite 8 |
| 3D | three.js 0.187 |
| Animação e rolagem | GSAP 3 e Lenis 1 |
| Modelo da palmilha | Blender 4.5, por script Python |
| Testes | `node --test`, Playwright, axe e Lighthouse |

## Como rodar localmente

Precisa do Node 22 ou mais novo (a publicação usa o 24). Não há banco de dados nem variável de ambiente obrigatória.

```bash
npm ci
npm run dev       # http://localhost:5173/plantea/
```

Para gerar e abrir a versão final:

```bash
npm run build     # grava em dist/
npm run preview   # http://localhost:4173/plantea/
```

Os testes de navegador usam o Google Chrome instalado (`CHROME_PATH` aponta para outro). Firefox e WebKit são baixados uma vez, com `npx playwright-core install firefox webkit`.

| Comando | O que faz |
|---|---|
| `npm run test:unidade` | testes de unidade |
| `npm test` | testes de ponta a ponta em Chromium, Firefox e WebKit |
| `npm run lighthouse` | mede desempenho no perfil de celular |
| `npm run medir:quadros` | mede os quadros por segundo do 3D |
| `npm run renders` | refaz as imagens estáticas da palmilha |
| `npm run ambiente` | refaz a luz do 3D; rode ao mudar a versão do three.js |
| `npm run modelo` | refaz o modelo 3D; `BLENDER` aponta para o executável do Blender |

O link do portfólio, o endereço público e o caminho base (`/plantea/`) ficam em [site.config.js](site.config.js). Cada merge na `main` publica o site no GitHub Pages.

Há uma cópia no Cloudflare, que não se atualiza sozinha: rode `npm run publicar:cloudflare` (na primeira vez, `npx wrangler login`).

## Saiba mais

- Arquitetura e decisões técnicas: [agent_context/SDD.md](agent_context/SDD.md)
- Resultados de qualidade e exceções: [agent_context/projeto/qa/RELATORIO.md](agent_context/projeto/qa/RELATORIO.md)
