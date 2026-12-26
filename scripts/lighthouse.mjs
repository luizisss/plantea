// `npm run lighthouse`: perfil de celular, 3 rodadas, mediana, contra o build servido em /plantea/ (SDD D-17).
// Rode com a máquina em repouso: outra carga na CPU piora os números.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import lighthouse from 'lighthouse'
import { subirBuildServido } from '../testes/e2e/ambiente.mjs'
import { mediana } from './medicao-de-quadros.mjs'

const RODADAS = 3
const PORTA_DO_DEVTOOLS = 9333
const METRICAS = {
  lcpMs: { auditoria: 'largest-contentful-paint', maximo: 2500 },
  cls: { auditoria: 'cumulative-layout-shift', maximo: 0.1 },
  tbtMs: { auditoria: 'total-blocking-time', maximo: 200 },
}
const PERFORMANCE_MINIMA = 90

/** Seletor do elemento de LCP: o nó citado na decomposição do LCP. */
function elementoDoLcp(lhr) {
  const itens = lhr.audits['lcp-breakdown-insight']?.details?.items ?? []
  return itens.find((item) => item.type === 'node')?.selector ?? null
}

async function rodada(endereco) {
  // Chrome novo em cada rodada, sem cache da anterior; com GPU, como nos outros medidores.
  const navegador = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: [`--remote-debugging-port=${PORTA_DO_DEVTOOLS}`, '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
  })
  try {
    const { lhr } = await lighthouse(endereco, { port: PORTA_DO_DEVTOOLS, onlyCategories: ['performance'], logLevel: 'error' })
    if (lhr.runtimeError) throw new Error(lhr.runtimeError.message)
    const medidas = Object.fromEntries(Object.entries(METRICAS).map(([nome, { auditoria }]) => [nome, lhr.audits[auditoria].numericValue]))
    return { performance: Math.round(lhr.categories.performance.score * 100), ...medidas, elementoDoLcp: elementoDoLcp(lhr), lhr }
  } finally {
    await navegador.close()
  }
}

const alvo = await subirBuildServido()
const rodadas = []
try {
  // Sem o `?teste` de `endereco()`: mede a página que o visitante recebe.
  for (let i = 0; i < RODADAS; i++) rodadas.push(await rodada(new URL('.', alvo.endereco()).href))
} finally {
  await alvo.fechar()
}

const medianas = Object.fromEntries(['performance', ...Object.keys(METRICAS)].map((nome) => [nome, mediana(rodadas.map((r) => r[nome]))]))
const motivos = []
if (medianas.performance < PERFORMANCE_MINIMA) motivos.push(`performance ${medianas.performance} < ${PERFORMANCE_MINIMA}`)
for (const [nome, { maximo }] of Object.entries(METRICAS)) if (medianas[nome] > maximo) motivos.push(`${nome} ${medianas[nome]} > ${maximo}`)
for (const { elementoDoLcp } of rodadas) if (!elementoDoLcp?.includes('topo__palco')) motivos.push(`LCP não é a imagem do topo: ${elementoDoLcp}`)

for (const { lhr, ...resumo } of rodadas) console.log(resumo)
console.log('mediana', medianas)
const pasta = new URL('../shots/', import.meta.url)
await mkdir(pasta, { recursive: true })
await writeFile(fileURLToPath(new URL('lighthouse.json', pasta)), JSON.stringify(rodadas.map((r) => r.lhr)))
console.log(motivos.length ? `REPROVADO: ${motivos.join('; ')}` : 'Aprovado.')
process.exit(motivos.length ? 1 : 0)
