// Medição dos 60 fps (SDD D-14): `npm run medir:quadros [-- --lento]`.
// Constrói a página, serve em /plantea/ e mede, num Chrome com janela e GPU emulando um celular com CPU 4x mais lenta,
// dois trechos: o topo (gesto horizontal contínuo) e a vista explodida (rolagem ida e volta pela seção das camadas).
// `--lento` abre a página com `?lento` (atraso artificial no laço): o comando tem de reprovar. CHROME_PATH troca o Chrome.
// Saída: resumo no terminal, shots/quadros-AAAA-MM-DD.json e código de saída 1 se algum trecho reprovar.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { abrirChrome, esperarCena, rolarPara, subirBuildServido } from '../testes/e2e/ambiente.mjs'
import { avaliarTrecho, LIMITES, resumirIntervalos } from './medicao-de-quadros.mjs'

const PASTA_DOS_RESULTADOS = new URL('../shots/', import.meta.url)

const CELULAR = Object.freeze({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
const CPU_MAIS_LENTA = 4
const AQUECIMENTO_MS = 2000
const MEDICAO_MS = 5000
/** Faixa da seção das camadas percorrida pela rolagem, em fração do progresso dela (a mesma do diagnóstico por seção). */
const FAIXA_DAS_CAMADAS = Object.freeze({ secao: 'camadas', de: 0.1, ate: 0.9 })
/** Vai e volta do dedo no topo: metade da largura útil do palco, a cada passo de ~16 ms. */
const PASSO_DO_DEDO_PX = 12
const PASSOS_POR_LADO = 12
const INTERVALO_DO_DEDO_MS = 16

const pediuLento = process.argv.includes('--lento')

/**
 * Roda na página: aquece e depois coleta os intervalos de requestAnimationFrame. Com `varredura`, rola em triângulo
 * (ida na primeira metade de cada período, volta na segunda) durante o aquecimento e a medição.
 */
function coletarIntervalos({ aquecimentoMs, medicaoMs, varredura }) {
  const alcance = (fracao) => {
    const secao = document.querySelector(`[data-cena="${varredura.secao}"]`)
    const topo = secao.getBoundingClientRect().top + window.scrollY
    const maximo = document.documentElement.scrollHeight - window.innerHeight
    return Math.min(Math.max(topo + fracao * secao.offsetHeight - window.innerHeight / 2, 0), maximo)
  }
  const de = varredura && alcance(varredura.de)
  const ate = varredura && alcance(varredura.ate)
  const html = document.documentElement
  const degrausNoInicio = window.__plantea.estado()?.degrausLeves ?? []
  return new Promise((resolver) => {
    const intervalos = []
    let inicio = null
    let anterior = null
    const passo = (agora) => {
      inicio ??= agora
      const decorrido = agora - inicio
      if (decorrido >= aquecimentoMs && anterior !== null) intervalos.push(agora - anterior)
      anterior = agora
      if (varredura) {
        const fase = (decorrido % medicaoMs) / medicaoMs
        window.__plantea.rolarPara(Math.round(de + (ate - de) * (fase < 0.5 ? 2 * fase : 2 - 2 * fase)))
      }
      if (decorrido < aquecimentoMs + medicaoMs) {
        requestAnimationFrame(passo)
        return
      }
      const estado = window.__plantea.estado()
      resolver({
        intervalos,
        tresDLigado: estado !== null && !html.classList.contains('sem-3d'),
        degrausNoInicio,
        degrausNoFim: estado?.degrausLeves ?? [],
        classe3dLeve: html.classList.contains('3d-leve'),
        densidade: estado?.densidade ?? null,
      })
    }
    requestAnimationFrame(passo)
  })
}

/** Dedo (toque real do DevTools) indo e voltando na horizontal sobre o palco do topo, até `parar()`. */
async function girarComODedo(contexto, pagina) {
  const sessao = await contexto.newCDPSession(pagina)
  const caixa = await pagina.locator('[data-gesto-de-giro]').boundingBox()
  const y = Math.round(caixa.y + caixa.height / 2)
  const xCentral = Math.round(caixa.x + caixa.width / 2)
  const tocar = (type, x) => sessao.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
  let ativo = true
  const execucao = (async () => {
    await tocar('touchStart', xCentral)
    let x = xCentral
    let sentido = 1
    let passosNoLado = 0
    while (ativo) {
      x += sentido * PASSO_DO_DEDO_PX
      await tocar('touchMove', x)
      await new Promise((resolver) => setTimeout(resolver, INTERVALO_DO_DEDO_MS))
      if (++passosNoLado === PASSOS_POR_LADO) {
        passosNoLado = 0
        sentido = -sentido
      }
    }
    await tocar('touchEnd')
  })()
  return {
    async parar() {
      ativo = false
      await execucao
    },
  }
}

/** Mede um trecho e devolve resumo, estado da página e decisão. */
function fecharTrecho(coleta) {
  const resumo = resumirIntervalos(coleta.intervalos)
  const degrausLeves = coleta.degrausNoFim
  return {
    ...resumo,
    tresDLigado: coleta.tresDLigado,
    degrausLevesNoInicio: coleta.degrausNoInicio,
    degrausLevesNoFim: degrausLeves,
    classe3dLeve: coleta.classe3dLeve,
    densidade: coleta.densidade,
    ...avaliarTrecho(resumo, { tresDLigado: coleta.tresDLigado, degrausLeves }),
  }
}

async function medirTopo(contexto, pagina) {
  await rolarPara(pagina, 0)
  const dedo = await girarComODedo(contexto, pagina)
  try {
    return fecharTrecho(await pagina.evaluate(coletarIntervalos, { aquecimentoMs: AQUECIMENTO_MS, medicaoMs: MEDICAO_MS, varredura: null }))
  } finally {
    await dedo.parar()
  }
}

async function medirVistaExplodida(pagina) {
  return fecharTrecho(await pagina.evaluate(coletarIntervalos, { aquecimentoMs: AQUECIMENTO_MS, medicaoMs: MEDICAO_MS, varredura: FAIXA_DAS_CAMADAS }))
}

function imprimirTrecho(nome, trecho) {
  const veredito = trecho.aprovado ? 'APROVADO' : 'REPROVADO'
  console.log(`${nome.padEnd(15)} mediana ${trecho.medianaFps} fps (${trecho.medianaMs} ms)  p95 ${trecho.p95Ms} ms  ${trecho.quadros} quadros  ${veredito}`)
  const degraus = trecho.degrausLevesNoFim.length > 0 ? trecho.degrausLevesNoFim.join(', ') : 'nenhum'
  console.log(`${''.padEnd(15)} degraus do modo leve: ${degraus}  (3d-leve no html: ${trecho.classe3dLeve ? 'sim' : 'não'})  densidade ${trecho.densidade?.toFixed(2)}`)
  for (const motivo of trecho.motivos) console.log(`${''.padEnd(15)} reprovou: ${motivo}`)
  for (const aviso of trecho.avisos) console.log(`${''.padEnd(15)} AVISO: ${aviso}`)
}

async function descobrirGpu(pagina) {
  return pagina.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
}

async function salvarResultado(resultado) {
  await mkdir(PASTA_DOS_RESULTADOS, { recursive: true })
  const dia = resultado.data.slice(0, 10)
  const arquivo = fileURLToPath(new URL(`quadros-${dia}.json`, PASTA_DOS_RESULTADOS))
  await writeFile(arquivo, JSON.stringify(resultado, null, 2))
  return arquivo
}

/** Abre a página como celular, espera o 3D e só então desacelera a CPU (o carregamento não entra na medição). */
async function prepararPagina(navegador, endereco) {
  const contexto = await navegador.newContext(CELULAR)
  const pagina = await contexto.newPage()
  await pagina.goto(endereco)
  const { motivo } = await esperarCena(pagina)
  if (motivo) throw new Error(`o 3D não rodou (${motivo}): a página caiu no modo sem 3D`)
  const sessao = await contexto.newCDPSession(pagina)
  await sessao.send('Emulation.setCPUThrottlingRate', { rate: CPU_MAIS_LENTA })
  return { contexto, pagina }
}

async function medir() {
  const alvo = await subirBuildServido()
  const navegador = await abrirChrome({ comJanela: true })
  try {
    const { contexto, pagina } = await prepararPagina(navegador, alvo.endereco(pediuLento ? '&lento' : ''))
    const gpu = await descobrirGpu(pagina)
    const trechos = { topo: await medirTopo(contexto, pagina), 'vista-explodida': await medirVistaExplodida(pagina) }
    const aprovado = Object.values(trechos).every((trecho) => trecho.aprovado)
    return {
      data: new Date().toISOString(),
      gpu,
      ambiente: { tela: '390x844', densidadeDoAparelho: CELULAR.deviceScaleFactor, cpuMaisLenta: CPU_MAIS_LENTA, aquecimentoMs: AQUECIMENTO_MS, medicaoMs: MEDICAO_MS },
      limites: LIMITES,
      lento: pediuLento,
      aprovado,
      trechos,
    }
  } finally {
    await navegador.close()
    await alvo.fechar()
  }
}

try {
  const resultado = await medir()
  console.log(`GPU: ${resultado.gpu}${pediuLento ? '  (modo ?lento: o resultado esperado é REPROVADO)' : ''}`)
  for (const [nome, trecho] of Object.entries(resultado.trechos)) imprimirTrecho(nome, trecho)
  console.log(await salvarResultado(resultado))
  console.log(resultado.aprovado ? `Aprovado: mediana ≥ ${LIMITES.medianaFpsMinima} fps e p95 ≤ ${LIMITES.p95MsMaximo} ms nos dois trechos.` : 'REPROVADO.')
  process.exit(resultado.aprovado ? 0 : 1)
} catch (erro) {
  console.error(`Medição não concluída: ${erro.message}`)
  process.exit(2)
}
