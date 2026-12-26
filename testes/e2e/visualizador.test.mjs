// Visualizador 3D na página principal (modelo-3d/visualizador-3d): confere, pela perspectiva do visitante, o build servido
// em /plantea/ (vite preview, porta própria). Chrome do sistema com GPU via playwright-core; o estado da cena vem de
// `window.__plantea.estado()`, que só existe com `?teste` na URL.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { abrirNavegador, construirSeNecessario, esperarAssentar, esperarCena, navegadorEmUso, portaDoNavegador, rolarParaPosicao } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PORTA_DO_BUILD = portaDoNavegador(4178)
const TELA_LARGA = { viewport: { width: 1440, height: 900 } }
const CELULAR = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const PASSO_DO_ARRASTO_PX = 20
const QUADROS_PARA_ROLAGEM_PARADA = 15
const PEDACO_DO_3D = /pagina-principal-3d|palmilha\.glb/
/** O navegador registra sozinho, como erro do console, a requisição que bloqueamos de propósito. */
const ERRO_DE_REDE_BLOQUEADA = /Failed to load resource/

let servidor
let chrome
let endereco

before(async () => {
  await construirSeNecessario()
  servidor = await preview({ root: RAIZ, logLevel: 'error', preview: { host: '127.0.0.1', port: PORTA_DO_BUILD, strictPort: true } })
  endereco = servidor.resolvedUrls.local[0]
  chrome = await abrirNavegador()
})

after(async () => {
  await chrome?.close()
  await new Promise((resolver) => servidor?.httpServer.close(resolver))
})

const estadoDa = (pagina) => pagina.evaluate(() => window.__plantea.estado())

/** Abre a página (com `?teste`) e espera o primeiro quadro, ou a queda para o modo sem 3D. */
async function abrir(navegador, opcoesDoContexto, parametros = '') {
  const contexto = await navegador.newContext(opcoesDoContexto)
  const pagina = await contexto.newPage()
  const erros = []
  pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
  pagina.on('pageerror', (erro) => erros.push(erro.message))
  await pagina.goto(`${endereco}?teste${parametros}`)
  const { motivo } = await esperarCena(pagina)
  return { contexto, pagina, erros, motivo }
}

/** Arrasto com um dedo, por eventos de toque reais do protocolo do DevTools, de (x, y) até (x + dx, y + dy). */
async function arrastarComODedo(contexto, pagina, { x, y, dx, dy }) {
  const sessao = await contexto.newCDPSession(pagina)
  const tocar = (type, xAtual, yAtual) =>
    sessao.send('Input.dispatchTouchEvent', { type, touchPoints: xAtual === undefined ? [] : [{ x: xAtual, y: yAtual }] })
  await tocar('touchStart', x, y)
  const passos = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / PASSO_DO_ARRASTO_PX)
  for (let i = 1; i <= passos; i++) await tocar('touchMove', x + (dx * i) / passos, y + (dy * i) / passos)
  await tocar('touchEnd')
}

/** Espera a inércia do toque acabar: a mesma rolagem por vários quadros seguidos. */
const esperarRolagemParar = (pagina) =>
  pagina.evaluate(
    (quadros) =>
      new Promise((resolver) => {
        let anterior
        let parados = 0
        const conferir = () => {
          parados = window.scrollY === anterior ? parados + 1 : 0
          anterior = window.scrollY
          if (parados === quadros) resolver()
          else requestAnimationFrame(conferir)
        }
        conferir()
      }),
    QUADROS_PARA_ROLAGEM_PARADA,
  )

async function centroDoGesto(pagina) {
  const caixa = await pagina.locator('[data-gesto-de-giro]').boundingBox()
  return { x: Math.round(caixa.x + caixa.width / 2), y: Math.round(caixa.y + caixa.height / 2) }
}

const SEM_TOQUE_POR_CDP =
  navegadorEmUso() !== 'chromium' && 'o arrasto com o dedo usa o protocolo do DevTools (CDP), que só o Chromium tem'

describe('visualizador 3D na página principal (build servido em /plantea/)', () => {
  test('o pedaço do 3D só é requisitado depois do load, e html.com-3d vem com o primeiro quadro', { timeout: 60_000 }, async () => {
    const contexto = await chrome.newContext(TELA_LARGA)
    const pagina = await contexto.newPage()
    try {
      const antesDoLoad = []
      const depoisDoLoad = []
      let carregou = false
      pagina.on('request', (pedido) => (carregou ? depoisDoLoad : antesDoLoad).push(pedido.url()))
      // o Firefox emite também o load do about:blank, antes de pedir o documento
      pagina.on('load', () => (carregou = pagina.url() !== 'about:blank'))
      await pagina.goto(`${endereco}?teste`)
      assert.deepEqual(antesDoLoad.filter((url) => PEDACO_DO_3D.test(url)), [], 'nada do 3D antes do load')
      assert.ok(antesDoLoad.some((url) => url.includes('topo-')), 'a imagem do topo vem antes (D-07)')
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('com-3d')), false, 'sem 3D antes do primeiro quadro')

      await esperarCena(pagina)
      assert.ok(depoisDoLoad.some((url) => /pagina-principal-3d.*\.js/.test(url)), 'o pedaço do 3D chegou depois do load')
      assert.ok(depoisDoLoad.some((url) => url.endsWith('palmilha.glb')), 'o modelo chegou depois do load')
      const classes = await pagina.evaluate(() => [...document.documentElement.classList])
      assert.ok(classes.includes('com-3d'), `classes: ${classes}`)
      assert.ok(!classes.includes('sem-3d'), `classes: ${classes}`)
      assert.ok((await estadoDa(pagina)).quadrosDesenhados > 0)
      assert.equal(await pagina.isVisible('.palco'), true)
    } finally {
      await contexto.close()
    }
  })

  test('com 3D, o render do topo cede lugar à palmilha sem mexer no layout', { timeout: 60_000 }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, TELA_LARGA)
    try {
      const { render, area } = await pagina.evaluate(() => ({
        render: getComputedStyle(document.querySelector('.topo__palco .render')).visibility,
        area: document.querySelector('.topo__palco').getBoundingClientRect().height,
      }))
      assert.equal(render, 'hidden')
      assert.ok(area > 200, `a área da palmilha continua no layout (${area} px)`)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('em 390 px com toque: arrasto vertical sobre a palmilha rola a página; o horizontal gira sem rolar', { timeout: 60_000, skip: SEM_TOQUE_POR_CDP }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, CELULAR)
    try {
      assert.equal(await pagina.evaluate(() => window.__plantea.lenisAtivo), false, 'no toque a rolagem é a nativa')
      const centro = await centroDoGesto(pagina)

      await arrastarComODedo(contexto, pagina, { ...centro, dx: 0, dy: -300 })
      await pagina.waitForTimeout(400)
      const rolagem = await pagina.evaluate(() => window.scrollY)
      assert.ok(rolagem > 150, `o arrasto vertical rolou a página (${rolagem} px)`)
      assert.ok(Math.abs((await estadoDa(pagina)).giro.y) < 0.01, 'e não girou a palmilha')

      await esperarRolagemParar(pagina)
      await pagina.evaluate(() => window.__plantea.rolarPara(0))
      await pagina.waitForFunction(() => window.scrollY === 0)
      await arrastarComODedo(contexto, pagina, { ...(await centroDoGesto(pagina)), dx: -160, dy: 0 })
      await pagina.waitForFunction(() => Math.abs(window.__plantea.estado().giro.y) > 0.5, null, { timeout: 5000 })
      assert.ok(Math.abs(await pagina.evaluate(() => window.scrollY)) < 2, 'o arrasto horizontal não rolou a página')
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('rolando para baixo pela seção "por dentro" a abertura cresce em três posições, e ao voltar decresce', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, TELA_LARGA)
    try {
      const fracoes = [0.14, 0.17, 0.2]
      const aberturaEm = async (fracao) => {
        await rolarParaPosicao(pagina, 'camadas', fracao)
        await esperarAssentar(pagina)
        const { alvo, atual } = await estadoDa(pagina)
        return { alvo: alvo.abertura, atual: atual.abertura }
      }
      const ida = []
      for (const fracao of fracoes) ida.push(await aberturaEm(fracao))
      const volta = []
      for (const fracao of [...fracoes].reverse()) volta.push(await aberturaEm(fracao))
      volta.reverse()

      const abertas = ida.map(({ atual }) => atual)
      assert.ok(abertas[0] > 0 && abertas[0] < abertas[1] && abertas[1] < abertas[2] && abertas[2] < 1, `crescente: ${abertas}`)
      for (let i = 0; i < fracoes.length; i++) {
        assert.ok(Math.abs(ida[i].alvo - volta[i].alvo) < 1e-3, `a volta repete a ida em ${fracoes[i]}: ${ida[i].alvo} × ${volta[i].alvo}`)
      }
      const aoVoltar = volta.map(({ atual }) => atual)
      assert.ok(aoVoltar[2] > aoVoltar[1] && aoVoltar[1] > aoVoltar[0], `decrescente ao voltar: ${[...aoVoltar].reverse()}`)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('os botões de uso mudam os pesos dos alvos de deformação da palmilha, com o texto e o aria-pressed', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, TELA_LARGA)
    try {
      await rolarParaPosicao(pagina, 'personalizacao', 0.5)
      await esperarAssentar(pagina)
      assert.deepEqual((await estadoDa(pagina)).deformacao, { corrida: 0, trabalho: 0 }, 'dia a dia é a forma base')

      const pesosEsperados = { corrida: { corrida: 1, trabalho: 0 }, trabalho: { corrida: 0, trabalho: 1 }, 'dia-a-dia': { corrida: 0, trabalho: 0 } }
      for (const [uso, esperado] of Object.entries(pesosEsperados)) {
        await pagina.locator(`button[data-uso="${uso}"]`).click()
        await esperarAssentar(pagina)
        const { deformacao } = await estadoDa(pagina)
        assert.ok(Math.abs(deformacao.corrida - esperado.corrida) < 1e-2, `${uso}: corrida ${deformacao.corrida}`)
        assert.ok(Math.abs(deformacao.trabalho - esperado.trabalho) < 1e-2, `${uso}: trabalho ${deformacao.trabalho}`)
        assert.equal(await pagina.locator(`button[data-uso="${uso}"]`).getAttribute('aria-pressed'), 'true')
        assert.equal(await pagina.locator('.uso-descricao p:visible').count(), 1)
      }

      await pagina.locator('button[data-uso="corrida"]').click()
      await rolarParaPosicao(pagina, 'camadas', 0.2)
      await esperarAssentar(pagina)
      const fora = (await estadoDa(pagina)).deformacao
      assert.ok(fora.corrida < 1e-2, `fora da personalização a palmilha volta à forma base (${fora.corrida})`)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('mapa de apoio: uma zona acesa por vez, a mesma do texto ativo', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, TELA_LARGA)
    try {
      for (const [fracao, zona] of [[0.3, 'arco'], [0.5, 'calcanhar'], [0.75, 'antepe']]) {
        await rolarParaPosicao(pagina, 'mapa-de-apoio', fracao)
        await esperarAssentar(pagina)
        const { atual } = await estadoDa(pagina)
        const brilhos = { arco: atual.zonaArco, calcanhar: atual.zonaCalcanhar, antepe: atual.zonaAntepe }
        for (const [nome, brilho] of Object.entries(brilhos)) {
          assert.ok(Math.abs(brilho - (nome === zona ? 1 : 0)) < 1e-2, `${fracao}: ${nome} = ${brilho}`)
        }
        assert.equal(await pagina.locator('.zona.ativa').getAttribute('data-etapa'), zona)
        assert.equal(await pagina.locator('.zona:visible').count(), 3)
      }
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('perguntas frequentes: a palmilha sai de cena e o laço para de desenhar, até a chamada final', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, TELA_LARGA)
    try {
      await rolarParaPosicao(pagina, 'perguntas', 0.5)
      await esperarAssentar(pagina)
      assert.ok((await estadoDa(pagina)).atual.presenca < 0.005, 'fora de cena')
      await pagina.mouse.move(300, 300)
      const antes = await estadoDa(pagina)
      await pagina.mouse.move(900, 500, { steps: 10 })
      await pagina.waitForTimeout(1000)
      const depois = await estadoDa(pagina)
      assert.ok(depois.quadrosDoLaco > antes.quadrosDoLaco, 'o laço do relógio continua girando')
      assert.equal(depois.quadrosDesenhados, antes.quadrosDesenhados, 'mas nenhum quadro é desenhado')

      await rolarParaPosicao(pagina, 'chamada', 0.5)
      await esperarAssentar(pagina)
      const volta = await estadoDa(pagina)
      assert.ok(volta.atual.presenca > 0.99, 'a palmilha volta na chamada final')
      assert.ok(volta.quadrosDesenhados > depois.quadrosDesenhados)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('com a aba escondida o laço para de desenhar', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir(chrome, TELA_LARGA)
    try {
      // O Chrome sem janela não esconde a aba de verdade: simula o que o navegador faz ao trocar de aba.
      await pagina.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      const antes = await estadoDa(pagina)
      await pagina.waitForTimeout(1000)
      assert.equal((await estadoDa(pagina)).quadrosDoLaco, antes.quadrosDoLaco, 'nenhuma volta do laço com a aba escondida')
    } finally {
      await contexto.close()
    }
  })

  test('com movimento reduzido: vista aberta com os rótulos sem rolar pela seção, e a personalização fica com os renders', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros } = await abrir(chrome, { ...TELA_LARGA, reducedMotion: 'reduce' })
    try {
      assert.equal(await pagina.evaluate(() => window.__plantea.movimentoReduzido), true)
      await rolarParaPosicao(pagina, 'camadas', 0.02)
      await esperarAssentar(pagina)
      const estado = await estadoDa(pagina)
      assert.equal(estado.atual.abertura, 1, 'vista explodida aberta')
      assert.equal(estado.atual.rotulos, 1)
      const opacidades = await pagina.$$eval('[data-camada]', (rotulos) => rotulos.map((rotulo) => Number(rotulo.style.opacity)))
      assert.equal(opacidades.length, 3)
      for (const opacidade of opacidades) assert.ok(opacidade > 0.9, `rótulo visível (${opacidade})`)
      const alturaDaSecao = await pagina.locator('#camadas').evaluate((secao) => secao.offsetHeight)
      assert.ok(alturaDaSecao < 3 * 900, `a seção não fica presa por telas e telas (${alturaDaSecao} px)`)

      await rolarParaPosicao(pagina, 'personalizacao', 0.5)
      await esperarAssentar(pagina)
      assert.ok((await estadoDa(pagina)).atual.presenca < 0.005, 'sem palmilha 3D na personalização')
      assert.equal(await pagina.locator('.personalizacao__figura img:visible').count(), 1, 'o render do uso fica visível')
      const antes = (await estadoDa(pagina)).quadrosDesenhados
      await pagina.waitForTimeout(800)
      assert.equal((await estadoDa(pagina)).quadrosDesenhados, antes, 'nada se mexe sozinho')
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('com WebGL desligado: html.sem-3d, nenhum pedaço do 3D e os renders visíveis', { timeout: 60_000 }, async () => {
    const semWebGL = await abrirNavegador({ semWebGL: true })
    try {
      const contexto = await semWebGL.newContext(TELA_LARGA)
      const pagina = await contexto.newPage()
      const erros = []
      const requisicoes = []
      pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
      pagina.on('pageerror', (erro) => erros.push(erro.message))
      pagina.on('request', (pedido) => requisicoes.push(pedido.url()))
      await pagina.goto(`${endereco}?teste`)
      const { motivo } = await esperarCena(pagina)
      assert.equal(motivo, 'sem-webgl')
      await pagina.waitForLoadState('networkidle')
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('sem-3d')), true)
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('com-3d')), false)
      assert.deepEqual(requisicoes.filter((url) => PEDACO_DO_3D.test(url)), [], 'o pedaço do 3D nem é baixado')
      assert.equal(await pagina.isVisible('.aviso-sem-3d'), true)
      assert.equal(await pagina.isVisible('.palco'), false)
      for (const render of ['.topo__palco .render', '.personalizacao__figura img:not([hidden])', '.mapa__figura .render']) {
        await pagina.locator(render).scrollIntoViewIfNeeded()
        assert.equal(await pagina.locator(render).evaluate((img) => getComputedStyle(img).visibility), 'visible', render)
      }
      assert.deepEqual(erros, [])
    } finally {
      await semWebGL.close()
    }
  })

  test('com o pedaço do 3D bloqueado: html.sem-3d e a página inteira, sem erro de código', { timeout: 60_000 }, async () => {
    const contexto = await chrome.newContext(TELA_LARGA)
    try {
      await contexto.route(PEDACO_DO_3D, (rota) => rota.abort())
      const pagina = await contexto.newPage()
      const erros = []
      pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
      pagina.on('pageerror', (erro) => erros.push(erro.message))
      await pagina.goto(`${endereco}?teste`)
      const { motivo } = await esperarCena(pagina)
      assert.equal(motivo, 'falha')
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('sem-3d')), true)
      assert.equal(await pagina.isVisible('h1'), true)
      assert.equal(await pagina.isVisible('.topo__palco .render'), true)
      assert.deepEqual(erros.filter((erro) => !ERRO_DE_REDE_BLOQUEADA.test(erro)), [])
    } finally {
      await contexto.close()
    }
  })

  test('?quadros mostra o contador de quadros e sem o parâmetro ele não existe', { timeout: 60_000 }, async () => {
    const com = await abrir(chrome, TELA_LARGA, '&quadros')
    try {
      await com.pagina.waitForFunction(() => document.querySelector('.contador-de-quadros')?.textContent.includes('fps'))
      assert.match(await com.pagina.locator('.contador-de-quadros').innerText(), /\d+ fps · cena \d+ · dens\. \d\.\d\d/)
    } finally {
      await com.contexto.close()
    }
    const sem = await abrir(chrome, TELA_LARGA)
    try {
      assert.equal(await sem.pagina.locator('.contador-de-quadros').count(), 0)
    } finally {
      await sem.contexto.close()
    }
  })
})
