// Casos de teste comuns às amostras da experiência 3D (SDD D-05, D-08, D-09, D-18; critério F3; critérios
// Modo leve e Modo sem 3D).
// Cada arquivo *.test.mjs chama `testarExperiencia` com a sua amostra; o servidor (porta 5174) e o
// Chrome do sistema sobem uma vez por arquivo e são encerrados no fim.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { montarQuadros, poseNaPosicao, POSE_BASE } from '../../src/3d/cena/coreografia.js'
import { criarPosesFixas, criarRoteiro } from '../../src/3d/cena/roteiro.js'
import { abrirChrome, enderecoDoPrototipo, esperarAssentar, esperarCena, rolarPara, rolarParaPosicao, subirServidor } from './ambiente.mjs'
import { DEGRAUS_LEVES } from '../../src/3d/cena/degraus-leves.js'
import { CLOSES, MOMENTOS } from './momentos.mjs'

export const TELAS = Object.freeze({
  largo: { viewport: { width: 1440, height: 900 } },
  estreito: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
})

const TOLERANCIA_POSICAO = 0.005
const TOLERANCIA_POSE = 1e-9
const PASSO_DO_ARRASTO_PX = 20
/** Os quatro degraus, cada um com a janela de 3 s + aquecimento de 0,5 s, mais folga. */
const ESPERA_DOS_DEGRAUS_MS = 40_000
/** Mínimo de quadros que nenhuma máquina alcança: força um degrau a cada janela. */
const FORCAR_QUADROS_BAIXOS = '&quadros-minimos=999'
const TODOS_OS_DEGRAUS = Object.values(DEGRAUS_LEVES)
/** Densidade mínima da cena (padrão de `iniciarExperiencia3d`). */
const DENSIDADE_MINIMA = 0.6

export const estadoDa = (pagina) => pagina.evaluate(() => window.__plantea.estado())
const nomesDasSecoes = (pagina) =>
  pagina.evaluate(() => [...document.querySelectorAll('[data-cena]')].map((secao) => secao.dataset.cena))

export function assertPosesIguais(obtida, esperada, contexto) {
  for (const campo of Object.keys(POSE_BASE)) {
    assert.ok(
      Math.abs(obtida[campo] - esperada[campo]) <= TOLERANCIA_POSE,
      `${contexto}: ${campo} = ${obtida[campo]}, esperado ${esperada[campo]}`,
    )
  }
}

/** Arrasto vertical com um dedo, por eventos de toque reais do protocolo do DevTools. */
async function arrastarComODedo(contexto, pagina, { x, deY, ateY }) {
  const sessao = await contexto.newCDPSession(pagina)
  const tocar = (type, y) => sessao.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] })
  await tocar('touchStart', deY)
  for (let y = deY; y >= ateY; y -= PASSO_DO_ARRASTO_PX) await tocar('touchMove', y)
  await tocar('touchEnd')
}

async function percorrer(pagina, momentos) {
  const registros = []
  for (const [, secao, fracao] of momentos) {
    await rolarParaPosicao(pagina, secao, fracao)
    await esperarAssentar(pagina)
    const navegacao = await pagina.evaluate(() => ({
      menu: document.querySelector('.menu a[aria-current]')?.getAttribute('href'),
      barra: new DOMMatrix(getComputedStyle(document.querySelector('.progresso__barra')).transform).a,
    }))
    registros.push({ secao, fracao, estado: await estadoDa(pagina), ...navegacao })
  }
  return registros
}

/**
 * Sobe servidor e navegador para o arquivo de teste e devolve como abrir a amostra.
 * @param {string} amostra nome em amostras/, sem extensão
 */
export function prepararAmostra(amostra) {
  const ambiente = { servidor: null, navegador: null }
  before(async () => {
    ambiente.servidor = await subirServidor()
    ambiente.navegador = await abrirChrome()
  })
  after(async () => {
    await ambiente.navegador?.close()
    await ambiente.servidor?.close()
  })

  /**
   * @param {object} opcoesDoContexto opções do contexto do Playwright (tela, toque, movimento reduzido)
   * @param {string} [parametros] parâmetros extras da URL (`&a=b`)
   * @param {Record<string, unknown>} [aparelhoSimulado] propriedades de `navigator` a simular (`connection`, `deviceMemory`)
   */
  async function abrirPagina(opcoesDoContexto, parametros = '', aparelhoSimulado = {}) {
    const contexto = await ambiente.navegador.newContext(opcoesDoContexto)
    await contexto.addInitScript((propriedades) => {
      for (const [nome, valor] of Object.entries(propriedades)) {
        Object.defineProperty(navigator, nome, { value: valor, configurable: true })
      }
    }, aparelhoSimulado)
    const pagina = await contexto.newPage()
    const erros = []
    pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
    pagina.on('pageerror', (erro) => erros.push(erro.message))
    await pagina.goto(enderecoDoPrototipo(ambiente.servidor, amostra, parametros))
    const { motivo } = await esperarCena(pagina)
    return { contexto, pagina, erros, motivo }
  }

  const endereco = (parametros = '') => enderecoDoPrototipo(ambiente.servidor, amostra, parametros)
  return { abrirPagina, endereco }
}

/** Confere o roteiro em ida e volta para um formato de tela. */
function testarRoteiro(abrirPagina, formato) {
  test(`poses do roteiro na ida e na volta (${formato})`, { timeout: 240_000 }, async (t) => {
    const { contexto, pagina, erros, motivo } = await abrirPagina(TELAS[formato])
    try {
      assert.equal(motivo, null, 'o 3D deveria rodar')
      const secoes = await nomesDasSecoes(pagina)
      const quadros = montarQuadros(secoes, criarRoteiro(formato))
      const ida = await percorrer(pagina, MOMENTOS)
      const volta = (await percorrer(pagina, [...MOMENTOS].reverse())).reverse()

      for (const [i, { secao, fracao, estado, menu }] of ida.entries()) {
        const rotulo = `${formato} ${secao} ${fracao}`
        assert.equal(menu, `#${secao}`, `${rotulo}: menu marca a seção atual`)
        assert.equal(volta[i].menu, menu, `${rotulo}: menu na volta`)
        const indice = secoes.indexOf(secao)
        assert.equal(estado.formato, formato)
        assert.ok(Math.abs(estado.posicao - (indice + fracao)) < TOLERANCIA_POSICAO, `${rotulo}: posição ${estado.posicao}`)
        assertPosesIguais(estado.alvo, poseNaPosicao(quadros, estado.posicao), `${rotulo} (roteiro)`)
        assertPosesIguais(volta[i].estado.alvo, estado.alvo, `${rotulo} (volta)`)
        assert.ok(Math.abs(volta[i].estado.posicao - estado.posicao) < TOLERANCIA_POSICAO, `${rotulo}: posição na volta`)
      }

      const pose = (secao, fracao) => ida.find((r) => r.secao === secao && r.fracao === fracao).estado.alvo
      assert.equal(pose('topo', 0.5).abertura, 0, 'topo montado')
      assert.ok(pose('topo', 0.5).cursor > 0.999, 'topo inclina com o cursor')
      assert.equal(pose('escaneamento', 0.26).material, 0, 'nuvem de pontos antes da linha')
      assert.ok(pose('escaneamento', 0.5).material > 0 && pose('escaneamento', 0.5).material < 1, 'linha no meio')
      for (const fracao of Object.values(CLOSES)) assert.equal(pose('camadas', fracao).abertura, 1, `camadas abertas em ${fracao}`)
      assert.ok(pose('camadas', CLOSES.cobertura).tamanho > 1.5, 'close na cobertura')
      assert.ok(pose('camadas', CLOSES.logotipo).tamanho > pose('camadas', CLOSES.cobertura).tamanho, 'close do logotipo, mais perto')
      assert.ok(pose('camadas', CLOSES.logotipo).focoX < -0.06, 'close do logotipo no calcanhar (−x)')
      assert.equal(pose('camadas', CLOSES.amortecimento).rasante, 1, 'luz rasante no close da EVA')
      assert.equal(pose('camadas', CLOSES.cobertura).rasante, 0, 'luz de estúdio fora do close da EVA')
      assert.ok(pose('camadas', CLOSES.cobertura).focoY > pose('camadas', CLOSES.amortecimento).focoY, 'close sobe para a cobertura e desce para o EVA')
      assert.ok(pose('camadas', CLOSES.amortecimento).focoY > pose('camadas', CLOSES.base).focoY, 'e depois para a base')
      assert.ok(pose('chamada', 0.5).tamanho > 5, 'close gigante da colmeia')
      assert.equal(pose('rodape', 0.5).abertura, 0, 'rodapé montado')
      assert.ok(ida[0].barra < 0.01, 'barra de progresso quase vazia no topo')
      for (let i = 1; i < ida.length; i++) assert.ok(ida[i].barra > ida[i - 1].barra, 'barra cresce com a rolagem')
      assert.notEqual(pose('para-quem', 0.5).rotY, pose('manifesto', 0.5).rotY, 'gira entre as seções')

      t.diagnostic(`atual assentado no alvo em ${ida.length} momentos, ida e volta`)
      assert.deepEqual(erros, [], 'sem erros no console')
    } finally {
      await contexto.close()
    }
  })
}

/** Confere que o 3D está ligado, no modo leve, sem nenhum sinal do modo sem 3D. */
async function assertModoLeveComCenaLigada(pagina) {
  const classes = await pagina.evaluate(() => [...document.documentElement.classList])
  assert.ok(classes.includes('3d-leve'), `classes: ${classes}`)
  assert.ok(classes.includes('com-3d'), `classes: ${classes}`)
  assert.ok(!classes.includes('sem-3d'), `classes: ${classes}`)
  assert.equal(await pagina.isVisible('.palco'), true, 'canvas visível')
  assert.equal(await pagina.locator('.aviso-recuo').count(), 0, 'nenhum aviso ao visitante')
  assert.equal(await pagina.isVisible('.aviso-sem-3d'), false)
}

/**
 * Registra os casos comuns: roteiro nos dois formatos, Lenis no computador, toque nativo no celular,
 * movimento reduzido, modo leve e modo sem WebGL.
 * @param {ReturnType<typeof prepararAmostra>} amostra
 */
export function testarExperiencia(amostra) {
  const { abrirPagina, endereco } = amostra
  testarRoteiro(abrirPagina, 'largo')
  testarRoteiro(abrirPagina, 'estreito')

  test('no computador a rolagem passa pelo Lenis e o close da cobertura mostra o rótulo dela', { timeout: 60_000 }, async () => {
    const { contexto, pagina, erros } = await abrirPagina(TELAS.largo)
    try {
      assert.equal(await pagina.evaluate(() => window.__plantea.lenisAtivo), true)
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('lenis')), true)
      await rolarParaPosicao(pagina, 'camadas', CLOSES.cobertura)
      await esperarAssentar(pagina)
      const opacidade = await pagina.evaluate(() => Number(document.querySelector('[data-camada="cobertura"]').style.opacity))
      assert.ok(opacidade > 0.9, `rótulo da cobertura visível (opacidade ${opacidade})`)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('em 390 px com toque, a rolagem é nativa (sem Lenis) e um arrasto vertical sobre a palmilha rola a página', { timeout: 60_000 }, async () => {
    const { contexto, pagina, erros } = await abrirPagina(TELAS.estreito)
    try {
      assert.equal(await pagina.evaluate(() => window.__plantea.lenisAtivo), false)
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('lenis')), false)
      // No formato estreito, a palmilha do topo fica em volta de y = 270 px.
      await arrastarComODedo(contexto, pagina, { x: 195, deY: 290, ateY: 10 })
      await pagina.waitForTimeout(500)
      const rolagem = await pagina.evaluate(() => window.scrollY)
      assert.ok(rolagem > 200, `o arrasto rolou a página (${rolagem} px)`)
      const estado = await estadoDa(pagina)
      assert.ok(estado.posicao > 0.5, 'a cena acompanhou a rolagem nativa')
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('com movimento reduzido, a pose é fixa por seção, sem inércia, e a cena parada não é redesenhada', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros } = await abrirPagina({ ...TELAS.largo, reducedMotion: 'reduce' })
    try {
      assert.equal(await pagina.evaluate(() => window.__plantea.movimentoReduzido), true)
      const fixas = criarPosesFixas('largo')
      for (const [secao, fracoes] of [
        ['topo', [0.3, 0.5]],
        ['escaneamento', [0.3, 0.6]],
        ['camadas', [0.2, 0.5, 0.8]],
        ['chamada', [0.3, 0.6]],
      ]) {
        for (const fracao of fracoes) {
          await rolarParaPosicao(pagina, secao, fracao)
          await esperarAssentar(pagina)
          const estado = await estadoDa(pagina)
          assert.equal(estado.secao, secao)
          assertPosesIguais(estado.alvo, { ...POSE_BASE, ...fixas[secao] }, `${secao} ${fracao}`)
          assertPosesIguais(estado.atual, estado.alvo, `${secao} ${fracao} (sem inércia)`)
          assert.equal(estado.alvo.cursor, 0)
          assert.equal(estado.alvo.flutuar, 0)
        }
      }
      assert.equal(fixas.camadas.abertura, 1, 'vista explodida já aberta')

      const antes = await estadoDa(pagina)
      await pagina.waitForTimeout(1000)
      const depois = await estadoDa(pagina)
      assert.ok(depois.quadrosDoLaco - antes.quadrosDoLaco > 10, 'o laço continua rodando')
      assert.equal(depois.quadrosDesenhados, antes.quadrosDesenhados, 'sem redesenho com a cena parada')
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('abaixo do mínimo de quadros, o 3D fica e o modo leve entra, um degrau por vez e sem aviso', { timeout: 90_000 }, async () => {
    const { contexto, pagina, erros, motivo } = await abrirPagina(TELAS.largo, FORCAR_QUADROS_BAIXOS)
    try {
      assert.equal(motivo, null, 'o 3D começa rodando')
      assert.deepEqual((await estadoDa(pagina)).degrausLeves, [], 'a cena começa completa')
      await pagina.waitForFunction(() => window.__plantea.estado().degrausLeves.length >= 1, null, { timeout: ESPERA_DOS_DEGRAUS_MS })
      const aposOPrimeiro = (await estadoDa(pagina)).degrausLeves
      assert.deepEqual(aposOPrimeiro, TODOS_OS_DEGRAUS.slice(0, aposOPrimeiro.length), 'os degraus seguem a ordem')
      assert.ok(aposOPrimeiro.length < TODOS_OS_DEGRAUS.length, 'um degrau por vez, não todos de uma vez')
      await pagina.waitForFunction(
        (total) => window.__plantea.estado().degrausLeves.length === total,
        TODOS_OS_DEGRAUS.length,
        { timeout: ESPERA_DOS_DEGRAUS_MS },
      )
      const estado = await estadoDa(pagina)
      assert.deepEqual(estado.degrausLeves, TODOS_OS_DEGRAUS)
      assert.equal(estado.quadrosIniciais.abaixo, true, 'a interface da experiência expõe a média baixa')
      assert.ok(estado.densidade <= DENSIDADE_MINIMA + 1e-9, `densidade mínima (${estado.densidade})`)
      await assertModoLeveComCenaLigada(pagina)
      const antes = (await estadoDa(pagina)).quadrosDesenhados
      await rolarParaPosicao(pagina, 'camadas', 0.5)
      await esperarAssentar(pagina)
      assert.ok((await estadoDa(pagina)).quadrosDesenhados > antes, 'o canvas continua desenhando')
      assert.equal(await pagina.isVisible('h1'), true)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('no último degrau, o texto do manifesto fica aceso por inteiro, sem animação por palavra', { timeout: 90_000 }, async () => {
    const { contexto, pagina } = await abrirPagina(TELAS.largo, FORCAR_QUADROS_BAIXOS)
    try {
      const palavrasApagadas = () => pagina.evaluate(() => document.querySelectorAll('[data-texto-aceso] .palavra:not(.acesa)').length)
      assert.ok((await palavrasApagadas()) > 0, 'no modo completo o texto começa apagado')
      await pagina.waitForFunction(
        (total) => window.__plantea.estado().degrausLeves.length === total,
        TODOS_OS_DEGRAUS.length,
        { timeout: ESPERA_DOS_DEGRAUS_MS },
      )
      assert.equal(await palavrasApagadas(), 0)
    } finally {
      await contexto.close()
    }
  })

  for (const [descricao, aparelho] of [
    ['economia de dados', { connection: { saveData: true } }],
    ['pouca memória (2 GB)', { deviceMemory: 2 }],
  ]) {
    test(`com ${descricao}, a página já começa no modo leve, com o 3D ligado`, { timeout: 60_000 }, async () => {
      const { contexto, pagina, erros, motivo } = await abrirPagina(TELAS.largo, '', aparelho)
      try {
        assert.equal(motivo, null)
        assert.deepEqual((await estadoDa(pagina)).degrausLeves, TODOS_OS_DEGRAUS)
        await assertModoLeveComCenaLigada(pagina)
        assert.deepEqual(erros, [])
      } finally {
        await contexto.close()
      }
    })
  }

  test('sem WebGL, a página fica no modo sem 3D, legível e sem erro', { timeout: 60_000 }, async () => {
    const semWebGL = await abrirChrome({ semWebGL: true })
    try {
      const pagina = await semWebGL.newPage(TELAS.largo)
      const erros = []
      pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
      pagina.on('pageerror', (erro) => erros.push(erro.message))
      await pagina.goto(endereco())
      const { motivo } = await esperarCena(pagina)
      assert.equal(motivo, 'sem-webgl')
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('sem-3d')), true)
      assert.equal(await pagina.isVisible('.aviso-sem-3d'), true)
      assert.equal(await pagina.isVisible('h1'), true)
      await rolarPara(pagina, 3000)
      assert.deepEqual(erros, [])
    } finally {
      await semWebGL.close()
    }
  })
}
