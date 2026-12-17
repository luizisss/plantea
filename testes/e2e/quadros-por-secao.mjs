// Quadros por segundo em cada seção da experiência 3D, nesta máquina (diagnóstico, não é o critério de D-14).
// Uso: npm run quadros:prototipo -- [prototipo|design] [rotulo]
//   rotulo: nome livre gravado no JSON (ex.: antes, depois). CHROME_PATH troca o Chrome.
// Em cada seção: parada no meio (cena viva: flutuação e cursor) e varredura contínua da rolagem pela seção.
// Saída: resumo no terminal e shots/quadros-<amostra>-<rotulo>.json (pasta fora do git).
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { abrirChrome, AMOSTRAS, enderecoDoPrototipo, esperarCena, rolarParaPosicao, subirServidor } from './ambiente.mjs'

const PASTA = new URL('../../shots/', import.meta.url)

/** Faixa varrida em cada seção, em fração do progresso dela. */
const SECOES = [
  ['topo', 0.3, 0.7],
  ['escaneamento', 0.15, 0.85],
  ['camadas', 0.1, 0.9],
  ['para-quem', 0.2, 0.8],
  ['manifesto', 0.2, 0.8],
  ['chamada', 0.2, 0.8],
  ['rodape', 0, 1],
]

const TELAS = [
  { nome: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { nome: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
]

const AQUECIMENTO_MS = 4000
const PARADA_MS = 2500
const VARREDURA_MS = 3000

/**
 * Mede na página: intervalos de requestAnimationFrame e quadros que a cena desenhou.
 * Com `varredura`, rola de uma fração a outra da seção a cada quadro (rolagem contínua).
 */
function medirNaPagina({ duracaoMs, varredura }) {
  const pontaDaSecao = (secao, fracao) => {
    const topo = secao.getBoundingClientRect().top + window.scrollY
    const maximo = document.documentElement.scrollHeight - window.innerHeight
    return Math.min(Math.max(topo + fracao * secao.offsetHeight - window.innerHeight / 2, 0), maximo)
  }
  const secao = varredura && document.querySelector(`[data-cena="${varredura.secao}"]`)
  const de = varredura && pontaDaSecao(secao, varredura.de)
  const ate = varredura && pontaDaSecao(secao, varredura.ate)
  return new Promise((resolver) => {
    const intervalos = []
    const quadrosNoInicio = window.__plantea.estado().quadrosDesenhados
    let inicio = null
    let anterior = null
    const passo = (agora) => {
      if (inicio === null) inicio = agora
      if (anterior !== null) intervalos.push(agora - anterior)
      anterior = agora
      const decorrido = agora - inicio
      if (varredura) window.__plantea.rolarPara(Math.round(de + (ate - de) * Math.min(decorrido / duracaoMs, 1)))
      if (decorrido < duracaoMs) {
        requestAnimationFrame(passo)
        return
      }
      resolver({
        duracaoMs: decorrido,
        intervalos,
        quadrosDaCena: window.__plantea.estado().quadrosDesenhados - quadrosNoInicio,
        densidade: window.__plantea.estado().densidade,
      })
    }
    requestAnimationFrame(passo)
  })
}

function resumir({ duracaoMs, intervalos, quadrosDaCena, densidade }) {
  const ordenados = [...intervalos].sort((a, b) => a - b)
  const p95 = ordenados[Math.min(ordenados.length - 1, Math.floor(ordenados.length * 0.95))] ?? 0
  return {
    fpsPagina: Number(((intervalos.length * 1000) / duracaoMs).toFixed(1)),
    fpsCena: Number(((quadrosDaCena * 1000) / duracaoMs).toFixed(1)),
    p95Ms: Number(p95.toFixed(1)),
    densidade: Number(densidade.toFixed(2)),
  }
}

const amostra = AMOSTRAS[process.argv[2] ?? 'prototipo']
if (!amostra) throw new Error(`Amostra desconhecida: ${process.argv[2]} (use ${Object.keys(AMOSTRAS).join(' ou ')})`)
const rotulo = process.argv[3] ?? 'medicao'
// A amostra com design recua para o modo sem 3D abaixo de 40 fps; ?3d=sempre mantém o 3D para medir.
const parametros = amostra === AMOSTRAS.design ? '&3d=sempre' : ''

const servidor = await subirServidor()
const navegador = await abrirChrome()
const resultado = { amostra, rotulo, data: new Date().toISOString(), gpu: null, telas: {} }
try {
  for (const { nome, ...tela } of TELAS) {
    const contexto = await navegador.newContext(tela)
    const pagina = await contexto.newPage()
    await pagina.goto(enderecoDoPrototipo(servidor, amostra, parametros))
    const { motivo } = await esperarCena(pagina)
    if (motivo) throw new Error(`O 3D não rodou (${motivo})`)
    resultado.gpu ??= await pagina.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
    await pagina.mouse.move(tela.viewport.width * 0.7, tela.viewport.height * 0.4)
    await pagina.waitForTimeout(AQUECIMENTO_MS)
    const linhas = {}
    for (const [secao, de, ate] of SECOES) {
      await rolarParaPosicao(pagina, secao, (de + ate) / 2)
      await pagina.waitForTimeout(800)
      const parada = resumir(await pagina.evaluate(medirNaPagina, { duracaoMs: PARADA_MS, varredura: null }))
      await rolarParaPosicao(pagina, secao, de)
      await pagina.waitForTimeout(500)
      const rolando = resumir(
        await pagina.evaluate(medirNaPagina, { duracaoMs: VARREDURA_MS, varredura: { secao, de, ate } }),
      )
      linhas[secao] = { parada, rolando }
      console.log(
        `${nome.padStart(4)} ${secao.padEnd(13)} parada: ${parada.fpsPagina} fps (cena ${parada.fpsCena}, p95 ${parada.p95Ms} ms)` +
          `  rolando: ${rolando.fpsPagina} fps (cena ${rolando.fpsCena}, p95 ${rolando.p95Ms} ms)  densidade ${rolando.densidade}`,
      )
    }
    resultado.telas[nome] = linhas
    await contexto.close()
  }
  await mkdir(PASTA, { recursive: true })
  const arquivo = fileURLToPath(new URL(`quadros-${amostra}-${rotulo}.json`, PASTA))
  await writeFile(arquivo, JSON.stringify(resultado, null, 2))
  console.log(`GPU: ${resultado.gpu}\n${arquivo}`)
} finally {
  await navegador.close()
  await servidor.close()
}
