// Capturas da página principal com 3D, em alguns pontos da rolagem, para olhar o enquadramento da palmilha
// (não cobre texto nem fica cortada). Uso: npm run capturas:pagina -- [1440|1024|768|390] [prefixo-do-momento]
// Constrói o site, serve em /plantea/ (vite preview) e grava em shots/pagina-3d-<tela>-<momento>.png (pasta fora do git).
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { abrirChrome, esperarAssentar, esperarCena, rolarParaPosicao } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PASTA = fileURLToPath(new URL('../../shots/', import.meta.url))
const PORTA = 4176

const TELAS = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  1024: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 },
  768: { viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

/** [nome, seção, fração, uso a clicar antes (opcional)] */
const MOMENTOS = [
  ['01-topo', 'topo', 0.5],
  ['02-escaneamento-pontos', 'escaneamento', 0.26],
  ['03-escaneamento-material', 'escaneamento', 0.85],
  ['04-personalizacao-dia-a-dia', 'personalizacao', 0.5],
  ['05-personalizacao-corrida', 'personalizacao', 0.5, 'corrida'],
  ['06-personalizacao-trabalho', 'personalizacao', 0.5, 'trabalho'],
  ['07-camadas-abertas', 'camadas', 0.22],
  ['08-close-cobertura', 'camadas', 0.335],
  ['09-close-amortecimento', 'camadas', 0.578],
  ['10-mapa-arco', 'mapa-de-apoio', 0.3],
  ['11-mapa-calcanhar', 'mapa-de-apoio', 0.5],
  ['12-mapa-antepe', 'mapa-de-apoio', 0.75],
  ['13-para-quem', 'para-quem', 0.5],
  ['13b-para-quem-entrada', 'para-quem', 0.08],
  ['14-especificacoes', 'especificacoes', 0.5],
  ['14b-especificacoes-entrada', 'especificacoes', 0.08],
  ['15-perguntas', 'perguntas', 0.5],
  ['16-chamada', 'chamada', 0.5],
  ['17-rodape', 'rodape', 0.6],
]

const telaPedida = process.argv[2]
const prefixo = process.argv[3] ?? ''
const telas = telaPedida && TELAS[telaPedida] ? [telaPedida] : Object.keys(TELAS)

await build({ root: RAIZ, logLevel: 'error' })
const servidor = await preview({ root: RAIZ, logLevel: 'error', preview: { port: PORTA, strictPort: true } })
const chrome = await abrirChrome()
await mkdir(PASTA, { recursive: true })
try {
  for (const tela of telas) {
    const contexto = await chrome.newContext(TELAS[tela])
    const pagina = await contexto.newPage()
    pagina.on('console', (mensagem) => mensagem.type() === 'error' && console.log('console:', mensagem.text()))
    pagina.on('pageerror', (erro) => console.log('erro:', erro.message))
    await pagina.goto(`${servidor.resolvedUrls.local[0]}?teste&nitido`)
    const { motivo } = await esperarCena(pagina)
    if (motivo) throw new Error(`O 3D não rodou (${motivo})`)
    await pagina.mouse.move(TELAS[tela].viewport.width * 0.2, TELAS[tela].viewport.height * 0.5)
    for (const [nome, secao, fracao, uso] of MOMENTOS.filter(([nome]) => nome.includes(prefixo))) {
      await rolarParaPosicao(pagina, secao, fracao)
      if (uso) await pagina.locator(`button[data-uso="${uso}"]`).click()
      await esperarAssentar(pagina)
      await pagina.waitForTimeout(400)
      await pagina.screenshot({ path: `${PASTA}pagina-3d-${tela}-${nome}.png` })
      console.log(`${tela} ${nome}`)
    }
    await contexto.close()
  }
} finally {
  await chrome.close()
  await new Promise((resolver) => servidor.httpServer.close(resolver))
}
