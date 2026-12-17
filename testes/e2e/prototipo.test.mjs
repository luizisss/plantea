// Protótipo da experiência 3D (SDD D-05, D-08, D-09, D-18; critério F3).
// Sobe o Vite na porta 5174 e usa o Chrome do sistema; encerra os dois no fim.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { montarQuadros, poseNaPosicao, POSE_BASE } from '../../src/3d/cena/coreografia.js'
import { criarPosesFixas, criarRoteiro } from '../../src/3d/cena/roteiro.js'
import {
  abrirChrome,
  enderecoDoPrototipo,
  esperarAssentar,
  esperarCena,
  rolarPara,
  rolarParaPosicao,
  subirServidor,
} from './ambiente.mjs'

const TELAS = {
  largo: { viewport: { width: 1440, height: 900 } },
  estreito: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

/** Momentos do roteiro: [seção, fração da seção]. */
const MOMENTOS = [
  ['topo', 0.5],
  ['escaneamento', 0.26],
  ['escaneamento', 0.5],
  ['camadas', 0.27],
  ['camadas', 0.38],
  ['camadas', 0.54],
  ['camadas', 0.7],
  ['para-quem', 0.5],
  ['manifesto', 0.5],
  ['chamada', 0.5],
  ['rodape', 0.5],
]

const TOLERANCIA_POSICAO = 0.005
const TOLERANCIA_POSE = 1e-9

let servidor
let navegador

before(async () => {
  servidor = await subirServidor()
  navegador = await abrirChrome()
})

after(async () => {
  await navegador?.close()
  await servidor?.close()
})

async function abrirPagina(opcoesDoContexto) {
  const contexto = await navegador.newContext(opcoesDoContexto)
  const pagina = await contexto.newPage()
  const erros = []
  pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
  pagina.on('pageerror', (erro) => erros.push(erro.message))
  await pagina.goto(enderecoDoPrototipo(servidor))
  const { motivo } = await esperarCena(pagina)
  return { contexto, pagina, erros, motivo }
}

const PASSO_DO_ARRASTO_PX = 20

/** Arrasto vertical com um dedo, por eventos de toque reais do protocolo do DevTools. */
async function arrastarComODedo(contexto, pagina, { x, deY, ateY }) {
  const sessao = await contexto.newCDPSession(pagina)
  const tocar = (type, y) => sessao.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] })
  await tocar('touchStart', deY)
  for (let y = deY; y >= ateY; y -= PASSO_DO_ARRASTO_PX) await tocar('touchMove', y)
  await tocar('touchEnd')
}

const estadoDa = (pagina) => pagina.evaluate(() => window.__plantea.estado())
const nomesDasSecoes = (pagina) =>
  pagina.evaluate(() => [...document.querySelectorAll('[data-cena]')].map((secao) => secao.dataset.cena))

function assertPosesIguais(obtida, esperada, contexto) {
  for (const campo of Object.keys(POSE_BASE)) {
    assert.ok(
      Math.abs(obtida[campo] - esperada[campo]) <= TOLERANCIA_POSE,
      `${contexto}: ${campo} = ${obtida[campo]}, esperado ${esperada[campo]}`,
    )
  }
}

async function percorrer(pagina, momentos) {
  const registros = []
  for (const [secao, fracao] of momentos) {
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

/** Confere o roteiro em ida e volta para um formato de tela. */
function testarRoteiro(formato) {
  test(`poses do roteiro na ida e na volta (${formato})`, { timeout: 180_000 }, async (t) => {
    const { contexto, pagina, erros, motivo } = await abrirPagina(TELAS[formato])
    try {
      assert.equal(motivo, null, 'o 3D deveria rodar')
      const quadros = montarQuadros(await nomesDasSecoes(pagina), criarRoteiro(formato))
      const ida = await percorrer(pagina, MOMENTOS)
      const volta = (await percorrer(pagina, [...MOMENTOS].reverse())).reverse()

      for (const [i, { secao, fracao, estado, menu }] of ida.entries()) {
        const rotulo = `${formato} ${secao} ${fracao}`
        assert.equal(menu, `#${secao}`, `${rotulo}: menu marca a seção atual`)
        assert.equal(volta[i].menu, menu, `${rotulo}: menu na volta`)
        const indice = (await nomesDasSecoes(pagina)).indexOf(secao)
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
      for (const fracao of [0.38, 0.54, 0.7]) assert.equal(pose('camadas', fracao).abertura, 1, `camadas abertas em ${fracao}`)
      assert.ok(pose('camadas', 0.38).tamanho > 1.5, 'close na cobertura')
      assert.ok(pose('camadas', 0.38).focoY > pose('camadas', 0.54).focoY, 'close sobe para a cobertura e desce para o EVA')
      assert.ok(pose('camadas', 0.54).focoY > pose('camadas', 0.7).focoY, 'e depois para a base')
      assert.ok(pose('chamada', 0.5).tamanho > 5, 'close gigante da colmeia')
      assert.equal(pose('rodape', 0.5).abertura, 0, 'rodapé montado')
      assert.ok(ida[0].barra < 0.01, 'barra de progresso quase vazia no topo')
      assert.ok(ida.at(-1).barra > 0.99, 'barra de progresso cheia no fim')
      for (let i = 1; i < ida.length; i++) assert.ok(ida[i].barra > ida[i - 1].barra, 'barra cresce com a rolagem')
      assert.notEqual(pose('para-quem', 0.5).rotY, ida.find((r) => r.secao === 'manifesto').estado.alvo.rotY, 'gira entre as seções')

      t.diagnostic(`atual assentado no alvo em ${ida.length} momentos, ida e volta`)
      assert.deepEqual(erros, [], 'sem erros no console')
    } finally {
      await contexto.close()
    }
  })
}

describe('protótipo da experiência 3D', () => {
  testarRoteiro('largo')
  testarRoteiro('estreito')

  test('no computador a rolagem passa pelo Lenis e o close da cobertura mostra o rótulo dela', { timeout: 60_000 }, async () => {
    const { contexto, pagina, erros } = await abrirPagina(TELAS.largo)
    try {
      assert.equal(await pagina.evaluate(() => window.__plantea.lenisAtivo), true)
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('lenis')), true)
      await rolarParaPosicao(pagina, 'camadas', 0.38)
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

  test('com movimento reduzido, a pose é fixa por seção e sem inércia', { timeout: 90_000 }, async () => {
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
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('sem WebGL, a página fica no modo sem 3D, legível e sem erro', { timeout: 60_000 }, async () => {
    const semWebGL = await abrirChrome({ semWebGL: true })
    try {
      const pagina = await semWebGL.newPage(TELAS.largo)
      const erros = []
      pagina.on('console', (mensagem) => mensagem.type() === 'error' && erros.push(mensagem.text()))
      pagina.on('pageerror', (erro) => erros.push(erro.message))
      await pagina.goto(enderecoDoPrototipo(servidor))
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

  test('mede quadros por segundo no topo e rolando pelas camadas (diagnóstico)', { timeout: 60_000 }, async (t) => {
    const { contexto, pagina } = await abrirPagina(TELAS.largo)
    try {
      const medir = async (acao) => {
        const inicio = await estadoDa(pagina)
        const t0 = Date.now()
        await acao()
        const fim = await estadoDa(pagina)
        return ((fim.quadrosDesenhados - inicio.quadrosDesenhados) * 1000) / (Date.now() - t0)
      }
      const parado = await medir(() => pagina.waitForTimeout(3000))
      const rolando = await medir(() =>
        pagina.evaluate(async () => {
          for (let y = 900; y < 6000; y += 60) {
            window.__plantea.rolarPara(y)
            await new Promise(requestAnimationFrame)
          }
        }),
      )
      t.diagnostic(`fps no topo: ${parado.toFixed(1)}; rolando pelas camadas: ${rolando.toFixed(1)}`)
      assert.ok(parado > 0)
    } finally {
      await contexto.close()
    }
  })
})
