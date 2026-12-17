// Capturas de cada momento do roteiro em 1440 e 390 px, em shots/ (pasta fora do git).
// Uso: npm run capturas:prototipo -- [prototipo|design]   (padrão: prototipo)
//   URL_PROTOTIPO=... reaproveita um servidor já aberto (endereço completo da amostra, com ?teste).
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { abrirChrome, AMOSTRAS, enderecoDoPrototipo, esperarAssentar, esperarCena, rolarParaPosicao, subirServidor } from './ambiente.mjs'
import { MOMENTOS } from './momentos.mjs'

const PASTA = new URL('../../shots/', import.meta.url)

const TELAS = [
  { nome: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { nome: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
]

const amostra = AMOSTRAS[process.argv[2] ?? 'prototipo']
if (!amostra) throw new Error(`Amostra desconhecida: ${process.argv[2]} (use ${Object.keys(AMOSTRAS).join(' ou ')})`)
// ?nitido: densidade cheia; ?3d=sempre: a amostra com design não recua para o modo sem 3D numa GPU fraca.
const parametros = `&nitido${amostra === AMOSTRAS.design ? '&3d=sempre' : ''}`

const servidor = process.env.URL_PROTOTIPO ? null : await subirServidor()
const endereco = process.env.URL_PROTOTIPO ? `${process.env.URL_PROTOTIPO}${parametros}` : enderecoDoPrototipo(servidor, amostra, parametros)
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
      const caminho = fileURLToPath(new URL(`${amostra}-${nome}-${arquivo}.png`, PASTA))
      await pagina.screenshot({ path: caminho })
      console.log(caminho)
    }
    await contexto.close()
  }
} finally {
  await navegador.close()
  await servidor?.close()
}
