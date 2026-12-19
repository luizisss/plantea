import { carregarPalmilha } from '../3d/modelo/carregar.js'
import { montarQuadros, poseNaPosicao, POSE_BASE, posesDiferentes, secaoNaPosicao } from '../3d/cena/coreografia.js'
import { criarDensidadeAdaptativa } from '../3d/cena/densidade-adaptativa.js'
import { criarProgressaoDeDegraus, DEGRAUS_LEVES } from '../3d/cena/degraus-leves.js'
import { criarEncenacao } from '../3d/cena/encenacao.js'
import { criarEscaneamento } from '../3d/cena/escaneamento.js'
import { criarIluminacao } from '../3d/cena/iluminacao.js'
import { DT_MAXIMO_S, fatorDeInercia, INERCIA, perseguir } from '../3d/cena/inercia.js'
import { criarPalco } from '../3d/cena/palco.js'
import { criarMonitorDeQuadros, QUADROS_POR_SEGUNDO_MINIMOS } from '../3d/cena/quadros-baixos.js'
import { criarRealceDeRelevo } from '../3d/cena/relevo.js'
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

/**
 * Abaixo destas diferenças a cena desenhada já é a mesma (0,0001 da tela é um décimo de pixel em 1440 px):
 * a pose assentou, o cursor parou e nada flutua, então o quadro não é redesenhado.
 */
const TOLERANCIA_DE_REDESENHO = 1e-4
const FLUTUACAO_DESPREZIVEL = 1e-3
/** Um intervalo maior que este entre quadros é pausa (aba voltando, depurador), não lentidão da cena. */
const PAUSA_S = 0.5

/**
 * Aparência da cena, decidida pela página (cores do tema).
 * @typedef {object} Aparencia
 * @property {import('../3d/cena/escaneamento.js').AparenciaDoEscaneamento} escaneamento
 * @property {{ cor: string, intensidade: number }} recorte luz de recorte, que separa as camadas do fundo
 * @property {{ cor: string, opacidade: number }} sombra sombra de contato
 */

/** @type {Aparencia} Visual neutro do protótipo do movimento (fundo claro). */
export const APARENCIA_NEUTRA = Object.freeze({
  escaneamento: Object.freeze({ pontos: '#5b6270', pontosQuentes: '#2f6fe0', linha: '#4d8dff', mistura: 'normal' }),
  recorte: Object.freeze({ cor: '#ffffff', intensidade: 1.2 }),
  sombra: Object.freeze({ cor: '#000000', opacidade: 0.42 }),
})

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
 * A cena só é redesenhada quando algo nela muda (pose, cursor, flutuação ou pontos do escaneamento).
 * @param {object} partes
 * @param {HTMLCanvasElement} partes.canvas
 * @param {HTMLElement[]} partes.secoes seções da história com `data-cena`, na ordem do HTML
 * @param {Record<string, HTMLElement>} partes.rotulos elemento do rótulo de cada camada
 * @param {string} partes.urlModelo
 * @param {boolean} partes.movimentoReduzido
 * @param {{ alvo: () => { x: number, y: number } } | null} partes.cursor null quando não há cursor
 * @param {number} [partes.densidadeMinima] piso da densidade adaptativa (padrão 0,6)
 * @param {Aparencia} [partes.aparencia] cores da cena (padrão: visual neutro do protótipo)
 * @param {(media: number) => void} [partes.aoQuadrosBaixos] chamada cada vez que a média de uma janela de
 *   quadros fica abaixo do mínimo (D-08, item 4); a experiência já aplicou o próximo degrau do modo leve,
 *   então quem chama só informa ou registra: o 3D nunca sai
 * @param {number} [partes.quadrosMinimos] quadros por segundo mínimos (padrão 40)
 * @param {boolean} [partes.comecarLeve] aplica todos os degraus do modo leve antes do primeiro quadro (D-08, item 3)
 * @param {(degrau: string) => void} [partes.aoDegrauLeve] chamada a cada degrau aplicado, na ordem de
 *   `DEGRAUS_LEVES`; a página aplica a parte dela (classe `3d-leve`, efeitos de texto)
 */
export async function iniciarExperiencia3d({
  canvas,
  secoes,
  rotulos,
  urlModelo,
  movimentoReduzido,
  cursor,
  densidadeMinima = DENSIDADE_MINIMA,
  aparencia = APARENCIA_NEUTRA,
  aoQuadrosBaixos = () => {},
  quadrosMinimos = QUADROS_POR_SEGUNDO_MINIMOS,
  comecarLeve = false,
  aoDegrauLeve = () => {},
}) {
  const nomesDasSecoes = secoes.map((secao) => secao.dataset.cena)
  let formato = formatoDaTela(window.innerWidth)
  const densidadeInicial = Math.min(window.devicePixelRatio, DENSIDADE_MAXIMA[formato])
  const palco = criarPalco(canvas, { densidade: densidadeInicial })
  const densidade = criarDensidadeAdaptativa({
    inicial: densidadeInicial,
    minima: Math.min(densidadeMinima, densidadeInicial),
  })
  let monitor = criarMonitorDeQuadros({ minimo: quadrosMinimos })
  const progressaoLeve = criarProgressaoDeDegraus()
  const palmilha = await carregarPalmilha(urlModelo)
  palco.cena.add(palmilha.grupo)

  const iluminacao = criarIluminacao(palco.cena, aparencia.recorte)
  const relevoDaEspuma = criarRealceDeRelevo(palmilha.camadas.amortecimento.material)
  const escaneamento = criarEscaneamento(palmilha, aparencia.escaneamento)
  const encenacao = criarEncenacao({ palmilha, camera: palco.camera })
  const sombra = criarSombraDeContato(palmilha.camadas, aparencia.sombra)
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
    semInclinacaoDoCursor: false,
    quadrosDoLaco: 0,
    quadrosDesenhados: 0,
  }
  estado.alvo = poseAlvo(estado.posicao)
  estado.atual = movimentoReduzido ? { ...estado.alvo } : poseDeEntrada(estado.alvo)

  /** O que foi desenhado por último, para saber se o quadro novo muda alguma coisa. */
  const desenhado = { pose: null, cursorX: 0, cursorY: 0, forcar: true, noQuadroAnterior: false }

  /** O que cada degrau do modo leve corta na cena; os efeitos de texto da página ficam com `aoDegrauLeve`. */
  const aplicadoresDeDegrau = {
    [DEGRAUS_LEVES.densidadeMinima]: () => palco.definirDensidade(densidade.fixarNaMinima()),
    [DEGRAUS_LEVES.escaneamentoSimples]: () => escaneamento.reduzirPontos(),
    [DEGRAUS_LEVES.semSombraENemBrilho]: () => {
      sombra.desligar()
      escaneamento.removerBrilhoAditivo()
    },
    [DEGRAUS_LEVES.efeitosLeves]: () => {
      estado.semInclinacaoDoCursor = true
    },
  }

  function aplicarProximoDegrau() {
    const degrau = progressaoLeve.proximo()
    if (degrau === null) return
    aplicadoresDeDegrau[degrau]()
    desenhado.forcar = true
    aoDegrauLeve(degrau)
  }

  function aoMediaAbaixoDoMinimo(media) {
    aplicarProximoDegrau()
    // Cada degrau pede uma janela nova: o custo medido antes dele não vale para a cena já mais leve.
    if (!progressaoLeve.esgotada()) monitor = criarMonitorDeQuadros({ minimo: quadrosMinimos })
    aoQuadrosBaixos(media)
  }

  function cenaMudou() {
    return (
      desenhado.forcar ||
      posesDiferentes(estado.atual, desenhado.pose, TOLERANCIA_DE_REDESENHO) ||
      Math.abs(estado.cursor.x - desenhado.cursorX) > TOLERANCIA_DE_REDESENHO ||
      Math.abs(estado.cursor.y - desenhado.cursorY) > TOLERANCIA_DE_REDESENHO ||
      estado.atual.flutuar > FLUTUACAO_DESPREZIVEL ||
      escaneamento.animado()
    )
  }

  function encenar() {
    const { elevacao, orientacao } = encenacao.aplicar(estado.atual, {
      cursorX: estado.cursor.x,
      cursorY: estado.cursor.y,
      tempo: estado.tempo,
    })
    iluminacao.aplicar(estado.atual.rasante, orientacao)
    relevoDaEspuma.aplicar(estado.atual.rasante)
    escaneamento.aplicar(estado.atual.material, estado.tempo)
    sombra.atualizar(estado.atual.sombra, elevacao)
    etiquetas.atualizar(estado.atual.rotulos, encenacao.progressos())
  }

  function lembrarDesenho() {
    desenhado.pose = { ...estado.atual }
    desenhado.cursorX = estado.cursor.x
    desenhado.cursorY = estado.cursor.y
    desenhado.forcar = false
    estado.quadrosDesenhados += 1
    if (estado.quadrosDesenhados === 1) document.documentElement.classList.add('com-3d')
  }

  /**
   * Mede o custo do quadro: ajusta a densidade e alimenta a média da janela atual. Só o intervalo
   * entre dois quadros desenhados seguidos mede o custo da cena.
   */
  function medirCusto(dt) {
    if (!desenhado.noQuadroAnterior || dt >= PAUSA_S) return
    const novaDensidade = densidade.registrarQuadro(Math.min(dt, DT_MAXIMO_S))
    if (novaDensidade !== null) {
      palco.definirDensidade(novaDensidade)
      desenhado.forcar = true
    }
    const resultado = monitor.registrarQuadro(dt)
    if (resultado?.abaixo) aoMediaAbaixoDoMinimo(resultado.media)
  }

  function quadro(tempo, dtMs) {
    const dt = dtMs / 1000
    estado.quadrosDoLaco += 1
    estado.posicao = historia.posicao()
    estado.alvo = poseAlvo(estado.posicao)
    if (movimentoReduzido) {
      estado.atual = { ...estado.alvo }
    } else {
      estado.tempo = tempo
      perseguirPose(estado.atual, estado.alvo, dt)
      const alvoDoCursor = cursor && !estado.semInclinacaoDoCursor ? cursor.alvo() : { x: 0, y: 0 }
      const fatorCursor = fatorDeInercia(INERCIA.cursor, dt)
      estado.cursor.x = perseguir(estado.cursor.x, alvoDoCursor.x, fatorCursor)
      estado.cursor.y = perseguir(estado.cursor.y, alvoDoCursor.y, fatorCursor)
    }

    if (!cenaMudou()) {
      desenhado.noQuadroAnterior = false
      return
    }
    encenar()
    palco.desenhar()
    lembrarDesenho()
    medirCusto(dt)
    desenhado.noQuadroAnterior = true
  }

  if (comecarLeve) while (!progressaoLeve.esgotada()) aplicarProximoDegrau()
  encenar()
  escaneamento.prepararSombreadores(palco.desenhar)

  // Um só relógio (D-18): o GSAP move o Lenis e, em seguida, desenha a cena.
  const ligarLaco = () => {
    desenhado.noQuadroAnterior = false
    gsap.ticker.add(quadro)
  }
  const desligarLaco = () => gsap.ticker.remove(quadro)
  const aoMudarVisibilidade = () => (document.hidden ? desligarLaco() : ligarLaco())
  const aoRedimensionar = () => {
    formato = formatoDaTela(window.innerWidth)
    palco.redimensionar()
    etiquetas.redimensionar()
    montarRoteiro()
    desenhado.forcar = true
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
      /** Voltas do laço (com ou sem desenho): a cada uma, alvo e atual são recalculados. */
      quadrosDoLaco: estado.quadrosDoLaco,
      quadrosDesenhados: estado.quadrosDesenhados,
      densidade: densidade.densidade(),
      /** Média da janela de quadros mais recente (D-08, item 4); null enquanto ela não fecha. */
      quadrosIniciais: monitor.resultado(),
      /** Degraus do modo leve já aplicados, na ordem (vazio: cena completa). */
      degrausLeves: progressaoLeve.aplicados(),
    }),
    destruir() {
      desligarLaco()
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
      window.removeEventListener('resize', aoRedimensionar)
      palco.destruir()
    },
  }
}
