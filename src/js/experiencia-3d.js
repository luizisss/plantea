import { carregarPalmilha } from '../3d/modelo/carregar.js'
import { montarQuadros, poseNaPosicao, POSE_BASE, secaoNaPosicao } from '../3d/cena/coreografia.js'
import { criarDensidadeAdaptativa } from '../3d/cena/densidade-adaptativa.js'
import { criarEncenacao } from '../3d/cena/encenacao.js'
import { criarEscaneamento } from '../3d/cena/escaneamento.js'
import { DT_MAXIMO_S, fatorDeInercia, INERCIA, perseguir } from '../3d/cena/inercia.js'
import { criarPalco } from '../3d/cena/palco.js'
import { criarPosesFixas, criarRoteiro, formatoDaTela } from '../3d/cena/roteiro.js'
import { criarRotulos } from '../3d/cena/rotulos.js'
import { criarSombraDeContato } from '../3d/cena/sombra.js'
import { acompanharSecoes } from './posicao-na-pagina.js'
import { gsap, ScrollTrigger } from './rolagem.js'

/** Densidade de pixels máxima: 2 no computador, 1,5 no celular (custo de preenchimento). */
const DENSIDADE_MAXIMA = Object.freeze({ largo: 2, estreito: 1.5 })
/** Abaixo disto a imagem fica borrada demais; melhor aceitar menos quadros. */
const DENSIDADE_MINIMA = 0.6

/** Campos que se movem como câmera (enquadramento) e os que se movem como objeto. */
const CAMPOS_DE_CAMERA = new Set(['x', 'y', 'tamanho', 'focoX', 'focoY', 'focoZ'])

/** Entrada da palmilha ao carregar: chega um pouco menor e girada, e a inércia a leva à pose. */
const ENTRADA = Object.freeze({ escala: 0.55, giroRad: -0.9 })

function poseDeEntrada(alvo) {
  return { ...alvo, tamanho: alvo.tamanho * ENTRADA.escala, rotY: alvo.rotY + ENTRADA.giroRad }
}

function perseguirPose(atual, alvo, dt) {
  const fatorCamera = fatorDeInercia(INERCIA.camera, dt)
  const fatorObjeto = fatorDeInercia(INERCIA.objeto, dt)
  for (const campo of Object.keys(POSE_BASE)) {
    atual[campo] = perseguir(atual[campo], alvo[campo], CAMPOS_DE_CAMERA.has(campo) ? fatorCamera : fatorObjeto)
  }
}

/**
 * A palmilha que acompanha a página inteira (D-05): canvas fixo, poses por seção, inércia.
 * @param {object} partes
 * @param {HTMLCanvasElement} partes.canvas
 * @param {HTMLElement[]} partes.secoes seções da história com `data-cena`, na ordem do HTML
 * @param {Record<string, HTMLElement>} partes.rotulos elemento do rótulo de cada camada
 * @param {string} partes.urlModelo
 * @param {boolean} partes.movimentoReduzido
 * @param {{ alvo: () => { x: number, y: number } } | null} partes.cursor null quando não há cursor
 * @param {number} [partes.densidadeMinima] piso da densidade adaptativa (padrão 0,6)
 */
export async function iniciarExperiencia3d({
  canvas,
  secoes,
  rotulos,
  urlModelo,
  movimentoReduzido,
  cursor,
  densidadeMinima = DENSIDADE_MINIMA,
}) {
  const nomesDasSecoes = secoes.map((secao) => secao.dataset.cena)
  let formato = formatoDaTela(window.innerWidth)
  const densidadeInicial = Math.min(window.devicePixelRatio, DENSIDADE_MAXIMA[formato])
  const palco = criarPalco(canvas, { densidade: densidadeInicial })
  const densidade = criarDensidadeAdaptativa({
    inicial: densidadeInicial,
    minima: Math.min(densidadeMinima, densidadeInicial),
  })
  const palmilha = await carregarPalmilha(urlModelo)
  palco.cena.add(palmilha.grupo)

  const escaneamento = criarEscaneamento(palmilha)
  const encenacao = criarEncenacao({ palmilha, camera: palco.camera })
  const sombra = criarSombraDeContato(palmilha.camadas)
  palco.cena.add(sombra.objeto)
  const etiquetas = criarRotulos({ ancoras: palmilha.ancoras, elementos: rotulos, camera: palco.camera })
  const historia = acompanharSecoes(secoes)

  let quadros = []
  let posesFixas = {}
  function montarRoteiro() {
    quadros = montarQuadros(nomesDasSecoes, criarRoteiro(formato))
    posesFixas = criarPosesFixas(formato)
  }
  montarRoteiro()

  function poseAlvo(posicao) {
    if (!movimentoReduzido) return poseNaPosicao(quadros, posicao)
    const secao = nomesDasSecoes[secaoNaPosicao(posicao, nomesDasSecoes.length)]
    return { ...POSE_BASE, ...posesFixas[secao] }
  }

  const estado = {
    posicao: historia.posicao(),
    alvo: null,
    atual: null,
    cursor: { x: 0, y: 0 },
    tempo: 0,
    quadrosDesenhados: 0,
  }
  estado.alvo = poseAlvo(estado.posicao)
  estado.atual = movimentoReduzido ? { ...estado.alvo } : poseDeEntrada(estado.alvo)

  function quadro(tempo, dtMs) {
    const dt = dtMs / 1000
    estado.posicao = historia.posicao()
    estado.alvo = poseAlvo(estado.posicao)
    if (movimentoReduzido) {
      estado.atual = { ...estado.alvo }
    } else {
      estado.tempo = tempo
      perseguirPose(estado.atual, estado.alvo, dt)
      const alvoDoCursor = cursor ? cursor.alvo() : { x: 0, y: 0 }
      const fatorCursor = fatorDeInercia(INERCIA.cursor, dt)
      estado.cursor.x = perseguir(estado.cursor.x, alvoDoCursor.x, fatorCursor)
      estado.cursor.y = perseguir(estado.cursor.y, alvoDoCursor.y, fatorCursor)
    }

    const { elevacao } = encenacao.aplicar(estado.atual, {
      cursorX: estado.cursor.x,
      cursorY: estado.cursor.y,
      tempo: estado.tempo,
    })
    escaneamento.aplicar(estado.atual.material)
    sombra.atualizar(estado.atual.sombra, elevacao)
    etiquetas.atualizar(estado.atual.rotulos, encenacao.progressos())
    palco.desenhar()
    const novaDensidade = densidade.registrarQuadro(Math.min(dt, DT_MAXIMO_S))
    if (novaDensidade !== null) palco.definirDensidade(novaDensidade)
    estado.quadrosDesenhados += 1
    if (estado.quadrosDesenhados === 1) document.documentElement.classList.add('com-3d')
  }

  // Um só relógio (D-18): o GSAP move o Lenis e, em seguida, desenha a cena.
  const ligarLaco = () => gsap.ticker.add(quadro)
  const desligarLaco = () => gsap.ticker.remove(quadro)
  const aoMudarVisibilidade = () => (document.hidden ? desligarLaco() : ligarLaco())
  const aoRedimensionar = () => {
    formato = formatoDaTela(window.innerWidth)
    palco.redimensionar()
    montarRoteiro()
  }
  document.addEventListener('visibilitychange', aoMudarVisibilidade)
  window.addEventListener('resize', aoRedimensionar)
  ScrollTrigger.refresh()
  ligarLaco()

  return {
    /** Cópia do estado da cena, para teste e diagnóstico. */
    estado: () => ({
      posicao: estado.posicao,
      secao: nomesDasSecoes[secaoNaPosicao(estado.posicao, nomesDasSecoes.length)],
      formato,
      alvo: { ...estado.alvo },
      atual: { ...estado.atual },
      camadas: encenacao.progressos(),
      quadrosDesenhados: estado.quadrosDesenhados,
      densidade: densidade.densidade(),
    }),
    destruir() {
      desligarLaco()
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
      window.removeEventListener('resize', aoRedimensionar)
      palco.destruir()
    },
  }
}
