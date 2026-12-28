import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import site from './site.config.js'
import { marcadoresDoSite, substituirMarcadores } from './scripts/marcadores-html.mjs'

const raiz = import.meta.dirname

// order 'pre': roda antes da troca %ENV% do próprio Vite e antes de ele
// resolver os <script>/<link>, então %BASE% já chega como caminho real.
function injetarSiteConfig() {
  const valores = marcadoresDoSite(site)
  return {
    name: 'plantea:site-config',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => substituirMarcadores(html, valores),
    },
  }
}

// Só no servidor de desenvolvimento: o Vite põe a base outra vez nos endereços do HTML que já a têm.
function tirarBaseRepetida() {
  return {
    name: 'plantea:base-repetida',
    apply: 'serve',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => html.replaceAll(`${site.base}${site.base.slice(1)}`, site.base),
    },
  }
}

export default defineConfig({
  base: site.base,
  input: {
    principal: resolve(raiz, 'index.html'),
    obrigado: resolve(raiz, 'obrigado/index.html'),
    naoEncontrada: resolve(raiz, '404.html'),
  },
  plugins: [injetarSiteConfig(), tirarBaseRepetida()],
})
