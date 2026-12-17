// Capturas de cada momento do roteiro em 1440 e 390 px, em shots/ (pasta fora do git).
// Uso: npm run capturas:prototipo   (URL_PROTOTIPO=... reaproveita um servidor já aberto)
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import {
  abrirChrome,
  enderecoDoPrototipo,
  esperarAssentar,
  esperarCena,
  rolarParaPosicao,
  subirServidor,
} from './ambiente.mjs'

const PASTA = new URL('../../shots/', import.meta.url)

const MOMENTOS = [
  ['01-topo', 'topo', 0.5],
  ['02-escaneamento-pontos', 'escaneamento', 0.26],
  ['03-escaneamento-linha', 'escaneamento', 0.5],
  ['04-camadas-abertas', 'camadas', 0.27],
  ['05-close-cobertura', 'camadas', 0.38],
  ['06-close-amortecimento', 'camadas', 0.54],
  ['07-close-base', 'camadas', 0.7],
  ['08-para-quem', 'para-quem', 0.45],
  ['09-manifesto', 'manifesto', 0.5],
  ['10-chamada', 'chamada', 0.5],
  ['11-rodape', 'rodape', 1],
]

const TELAS = [
  { nome: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { nome: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
]

const servidor = process.env.URL_PROTOTIPO ? null : await subirServidor()
const endereco = `${process.env.URL_PROTOTIPO ?? enderecoDoPrototipo(servidor)}&nitido`
const navegador = await abrirChrome()
try {
  await mkdir(PASTA, { recursive: true })
  for (const { nome, ...tela } of TELAS) {
    const contexto = await navegador.newContext(tela)
    const pagina = await contexto.newPage()
    pagina.on('console', (mensagem) => mensagem.type() === 'error' && console.error('console:', mensagem.text()))
    pagina.on('pageerror', (erro) => console.error('pageerror:', erro.message))
    await pagina.goto(endereco)
    await esperarCena(pagina)
    if (nome === '1440') {
      const renderizador = await pagina.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2')
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      })
      console.log('GPU:', renderizador)
    }
    for (const [arquivo, secao, fracao] of MOMENTOS) {
      await rolarParaPosicao(pagina, secao, fracao)
      await esperarAssentar(pagina)
      await pagina.waitForTimeout(250)
      const caminho = fileURLToPath(new URL(`experiencia-${nome}-${arquivo}.png`, PASTA))
      await pagina.screenshot({ path: caminho })
      console.log(caminho)
    }
    await contexto.close()
  }
} finally {
  await navegador.close()
  await servidor?.close()
}
