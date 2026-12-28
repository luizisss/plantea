// Servidor de desenvolvimento e Chrome do sistema para os testes e capturas do protótipo.
// Usa playwright-core com o Chrome instalado na máquina: nenhum Chrome é baixado.
// Firefox e WebKit, que só a suíte completa usa, vêm do `npx playwright-core install firefox webkit`.
import { fileURLToPath } from 'node:url'
import { chromium, firefox, webkit } from 'playwright-core'
import { build, createServer, preview } from 'vite'

/** Porta própria: a 5173 fica livre para o `npm run dev` de quem está trabalhando. */
export const PORTA_DO_PROTOTIPO = 5174
const RAIZ_DO_PROJETO = new URL('../../', import.meta.url)

/** Amostras da experiência 3D (arquivos em amostras/, sem a extensão). */
export const AMOSTRAS = Object.freeze({ prototipo: 'experiencia', design: 'experiencia-design' })

/**
 * Endereço de uma amostra, com `?teste` para expor o estado da cena.
 * @param {import('vite').ViteDevServer} servidor
 * @param {string} [amostra] nome do arquivo em amostras/, sem a extensão
 * @param {string} [parametros] parâmetros extras da URL, no formato `&a=b`
 */
export function enderecoDoPrototipo(servidor, amostra = AMOSTRAS.prototipo, parametros = '') {
  return `${servidor.resolvedUrls.local[0]}amostras/${amostra}.html?teste${parametros}`
}

const PORTA_DO_BUILD = 4179

/**
 * Constrói a página e a serve como o GitHub Pages serve (`vite preview`, em /plantea/).
 * @returns {Promise<{ endereco: (parametros?: string) => string, fechar: () => Promise<void> }>} `endereco` já leva `?teste`
 */
export async function subirBuildServido() {
  const raiz = fileURLToPath(RAIZ_DO_PROJETO)
  await build({ root: raiz, logLevel: 'error' })
  const servidor = await preview({ root: raiz, logLevel: 'error', preview: { port: PORTA_DO_BUILD, strictPort: true } })
  return {
    endereco: (parametros = '') => `${servidor.resolvedUrls.local[0]}?teste${parametros}`,
    fechar: () => new Promise((resolver) => servidor.httpServer.close(resolver)),
  }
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
 * @param {{ semWebGL?: boolean, comJanela?: boolean }} opcoes `comJanela`: Chrome visível, sem o modo headless
 */
export function abrirChrome({ semWebGL = false, comJanela = false } = {}) {
  const argumentos = semWebGL ? ['--disable-webgl', '--disable-3d-apis'] : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11']
  return chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: !comJanela,
    args: argumentos,
  })
}

/** Navegadores da suíte completa (`npm test`); a variável `NAVEGADOR` escolhe um deles. */
export const NAVEGADORES = Object.freeze(['chromium', 'firefox', 'webkit'])

export const navegadorEmUso = () => process.env.NAVEGADOR ?? 'chromium'

/** Script que faz o navegador responder "sem WebGL", para os navegadores sem opção de linha de comando para isso. */
const SCRIPT_SEM_WEBGL = `
  const contextoOriginal = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
    return /webgl/i.test(tipo) ? null : contextoOriginal.call(this, tipo, ...resto)
  }
`

/** Entrega um navegador cujos contextos novos já nascem sem WebGL. */
function semWebGLNoContexto(navegador) {
  const novoContexto = navegador.newContext.bind(navegador)
  navegador.newContext = async (opcoes) => {
    const contexto = await novoContexto(opcoes)
    await contexto.addInitScript(SCRIPT_SEM_WEBGL)
    return contexto
  }
  return navegador
}

/** Deslocamento das portas por navegador, para a suíte completa rodar os três ao mesmo tempo. */
const DESLOCAMENTO_DE_PORTA = Object.freeze({ chromium: 0, firefox: 100, webkit: 200 })

/** A porta do arquivo de teste no navegador em uso; no Chromium é a própria porta base. */
export const portaDoNavegador = (portaBase) => portaBase + DESLOCAMENTO_DE_PORTA[navegadorEmUso()]

/** Constrói o dist/, a não ser que rodar-suite.mjs já o tenha construído (`DIST_CONSTRUIDO`). */
export async function construirSeNecessario() {
  if (!process.env.DIST_CONSTRUIDO) await build({ root: fileURLToPath(RAIZ_DO_PROJETO), logLevel: 'error' })
}

/**
 * Endereço do site a testar: o build servido aqui ou, com `BASE_URL`, o site já publicado.
 * @param {number} porta porta do servidor local
 * @returns {Promise<{ endereco: string, fechar: () => Promise<void> }>} `endereco` termina em `/plantea/`
 */
export async function abrirSite(porta) {
  if (process.env.BASE_URL) return { endereco: process.env.BASE_URL, fechar: async () => {} }
  await construirSeNecessario()
  const servidor = await preview({ root: fileURLToPath(RAIZ_DO_PROJETO), logLevel: 'error', preview: { host: '127.0.0.1', port: porta, strictPort: true } })
  return { endereco: servidor.resolvedUrls.local[0], fechar: () => new Promise((resolver) => servidor.httpServer.close(resolver)) }
}

/**
 * Navegador escolhido por `NAVEGADOR` (chromium, firefox ou webkit). Chromium é o Chrome do sistema (`abrirChrome`);
 * Firefox e WebKit vêm do `npx playwright-core install firefox webkit`.
 * `semWebGL`: o visitante não tem WebGL (a página deve cair no modo sem 3D).
 */
export async function abrirNavegador({ semWebGL = false } = {}) {
  const nome = navegadorEmUso()
  if (nome === 'chromium') return abrirChrome({ semWebGL })
  if (nome === 'firefox') return firefox.launch({ firefoxUserPrefs: semWebGL ? { 'webgl.disabled': true } : {} })
  if (nome === 'webkit') {
    const navegador = await webkit.launch()
    return semWebGL ? semWebGLNoContexto(navegador) : navegador
  }
  throw new Error(`NAVEGADOR desconhecido: ${nome} (use ${NAVEGADORES.join(', ')})`)
}

/** Espera o 3D desenhar o primeiro quadro (ou a página cair no modo sem 3D). */
export async function esperarCena(pagina) {
  await pagina.waitForFunction(() => window.__plantea !== undefined)
  const { motivo } = await pagina.evaluate(() => window.__plantea.pronto)
  if (motivo) return { motivo }
  await pagina.waitForFunction(() => {
    const estado = window.__plantea.estado()
    return estado !== null && estado.quadrosDesenhados > 0 && estado.quadrosDoLaco > 2
  })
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

/**
 * Espera algumas voltas do laço (a rolagem chegar à cena) e a inércia levar a pose atual até o alvo.
 * Conta voltas do laço, não quadros desenhados: a cena parada não é redesenhada.
 */
export async function esperarAssentar(pagina, limiteMs = 8000) {
  const quadroInicial = await pagina.evaluate(() => window.__plantea.estado().quadrosDoLaco)
  await pagina.waitForFunction(
    ({ tolerancia, minimo }) => {
      const estado = window.__plantea.estado()
      if (estado.quadrosDoLaco < minimo) return false
      return Object.keys(estado.alvo).every((campo) => {
        const escala = campo === 'tamanho' ? estado.alvo.tamanho : 1
        return Math.abs(estado.alvo[campo] - estado.atual[campo]) / escala < tolerancia
      })
    },
    { tolerancia: TOLERANCIA_ASSENTADA, minimo: quadroInicial + QUADROS_ANTES_DE_CONFERIR },
    { timeout: limiteMs, polling: 100 },
  )
}
