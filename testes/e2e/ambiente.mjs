// Servidor de desenvolvimento e Chrome do sistema para os testes e capturas do protótipo.
// Usa playwright-core com o Chrome instalado na máquina: nenhum navegador é baixado.
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

/** Porta própria: a 5173 fica livre para o `npm run dev` de quem está trabalhando. */
export const PORTA_DO_PROTOTIPO = 5174
const RAIZ_DO_PROJETO = new URL('../../', import.meta.url)

/** Endereço da página do protótipo, com `?teste` para expor o estado da cena. */
export function enderecoDoPrototipo(servidor) {
  return `${servidor.resolvedUrls.local[0]}amostras/experiencia.html?teste`
}

export async function subirServidor() {
  const servidor = await createServer({
    root: fileURLToPath(RAIZ_DO_PROJETO),
    logLevel: 'error',
    server: { port: PORTA_DO_PROTOTIPO, strictPort: true },
  })
  await servidor.listen()
  return servidor
}

/**
 * Chrome do sistema. Com GPU (ANGLE sobre Direct3D no Windows) para luz e materiais de verdade;
 * `CHROME_PATH` troca o executável.
 * @param {{ semWebGL?: boolean }} opcoes
 */
export function abrirChrome({ semWebGL = false } = {}) {
  const argumentos = semWebGL ? ['--disable-webgl', '--disable-3d-apis'] : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11']
  return chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: argumentos,
  })
}

/** Espera o 3D desenhar o primeiro quadro (ou a página cair no modo sem 3D). */
export async function esperarCena(pagina) {
  await pagina.waitForFunction(() => window.__plantea !== undefined)
  const { motivo } = await pagina.evaluate(() => window.__plantea.pronto)
  if (motivo) return { motivo }
  await pagina.waitForFunction(() => (window.__plantea.estado()?.quadrosDesenhados ?? 0) > 2)
  return { motivo: null }
}

/**
 * Rola até a posição da história `índice da seção + fração` (convenção de src/js/posicao-na-pagina.js:
 * a seção conta do topo dela no meio da tela até o fim dela no meio da tela).
 * @returns {Promise<number>} a rolagem usada, em px
 */
export async function rolarParaPosicao(pagina, nomeDaSecao, fracao) {
  return pagina.evaluate(
    ({ nomeDaSecao, fracao }) => {
      const secao = document.querySelector(`[data-cena="${nomeDaSecao}"]`)
      const topo = secao.getBoundingClientRect().top + window.scrollY
      const maximo = document.documentElement.scrollHeight - window.innerHeight
      const y = Math.min(Math.max(Math.round(topo + fracao * secao.offsetHeight - window.innerHeight / 2), 0), maximo)
      window.__plantea.rolarPara(y)
      return y
    },
    { nomeDaSecao, fracao },
  )
}

/** Rola para uma posição absoluta (px). */
export function rolarPara(pagina, y) {
  return pagina.evaluate((y) => window.__plantea.rolarPara(y), y)
}

const TOLERANCIA_ASSENTADA = 1e-3

const QUADROS_ANTES_DE_CONFERIR = 3

/** Espera alguns quadros novos (a rolagem chegar à cena) e a inércia levar a pose atual até o alvo. */
export async function esperarAssentar(pagina, limiteMs = 8000) {
  const quadroInicial = await pagina.evaluate(() => window.__plantea.estado().quadrosDesenhados)
  await pagina.waitForFunction(
    ({ tolerancia, minimo }) => {
      const estado = window.__plantea.estado()
      if (estado.quadrosDesenhados < minimo) return false
      return Object.keys(estado.alvo).every((campo) => {
        const escala = campo === 'tamanho' ? estado.alvo.tamanho : 1
        return Math.abs(estado.alvo[campo] - estado.atual[campo]) / escala < tolerancia
      })
    },
    { tolerancia: TOLERANCIA_ASSENTADA, minimo: quadroInicial + QUADROS_ANTES_DE_CONFERIR },
    { timeout: limiteMs, polling: 100 },
  )
}
