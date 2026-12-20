// Capturas das páginas de obrigado e 404 em 1440 e 390, em shots/. Uso: node testes/e2e/capturas-secundarias.mjs
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { abrirChrome } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PAGINAS = { obrigado: 'obrigado/', '404': '404.html' }
const LARGURAS = [1440, 390]

const servidor = await preview({ root: RAIZ, logLevel: 'error', preview: { port: 4181, strictPort: true } })
const chrome = await abrirChrome({ semWebGL: true })
try {
  for (const [nome, caminho] of Object.entries(PAGINAS)) {
    for (const largura of LARGURAS) {
      const pagina = await chrome.newPage({ viewport: { width: largura, height: 900 } })
      await pagina.goto(`${servidor.resolvedUrls.local[0]}${caminho}`, { waitUntil: 'networkidle' })
      await pagina.evaluate(() => document.fonts.ready)
      await pagina.screenshot({ path: join(RAIZ, 'shots', `secundaria-${nome}-${largura}.png`), fullPage: true })
      await pagina.close()
    }
  }
} finally {
  await chrome.close()
  await new Promise((resolver) => servidor.httpServer.close(resolver))
}
