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

export default defineConfig({
  base: site.base,
  input: {
    principal: resolve(raiz, 'index.html'),
    obrigado: resolve(raiz, 'obrigado/index.html'),
    naoEncontrada: resolve(raiz, '404.html'),
  },
  plugins: [injetarSiteConfig()],
})
