import { pontoNaCamadaAberta } from './explosao.js'

/**
 * Roteiro da página (SDD D-05): a pose da palmilha em cada seção.
 * Puro: só dados e a montagem deles por formato de tela.
 *
 * As frações de cada seção dependem da altura dela no CSS (progresso medido do topo da seção no meio
 * da tela até o fim dela no meio da tela). Numa seção de altura h telas, a parte presa (sticky) vai
 * de 0,5/h a (h − 0,5)/h. Alturas usadas aqui: escaneamento 2,5 telas; camadas 4,5 telas; mapa de apoio 3 telas.
 */

export const FORMATOS = Object.freeze({ largo: 'largo', medio: 'medio', estreito: 'estreito' })

/** Largura (px) a partir da qual a palmilha divide a tela com o texto em vez de ficar acima dele. */
export const LARGURA_MINIMA_FORMATO_MEDIO = 768
/** A partir daqui a coluna de texto tem a largura cheia; antes, ela estreita (com-3d.css) e a palmilha vai mais para o lado. */
export const LARGURA_MINIMA_FORMATO_LARGO = 1200

/** @param {number} largura largura da janela em px */
export function formatoDaTela(largura) {
  if (largura >= LARGURA_MINIMA_FORMATO_LARGO) return FORMATOS.largo
  return largura >= LARGURA_MINIMA_FORMATO_MEDIO ? FORMATOS.medio : FORMATOS.estreito
}

const VOLTA = Math.PI * 2

/** Etapas de texto dentro das seções presas, em fração do progresso da seção. */
export const ETAPAS = Object.freeze({
  escaneamento: Object.freeze({ escaneie: [0, 0.32], modela: [0.32, 0.52], chega: [0.52, 1.01] }),
  camadas: Object.freeze({
    abertura: [0, 0.28],
    cobertura: [0.28, 0.4],
    logotipo: [0.4, 0.52],
    amortecimento: [0.52, 0.645],
    base: [0.645, 0.77],
    remonta: [0.77, 1.01],
  }),
  /** Seção de 3 telas: a parte presa vai de 0,17 a 0,83 e cada zona ocupa um terço dela. */
  'mapa-de-apoio': Object.freeze({ arco: [0, 0.39], calcanhar: [0.39, 0.61], antepe: [0.61, 1.01] }),
})

/** Pontos de interesse da superfície de cada camada (m, espaço da palmilha; calcanhar em −x). */
/** Perto da âncora de cada camada (borda lateral), para o rótulo continuar na tela no close. */
const PONTO_CLOSE = Object.freeze({
  cobertura: [0.045, 0.012, 0.018],
  amortecimento: [0.0, 0.01, 0.022],
  base: [-0.055, 0.009, 0.012],
})
const PONTO_COLMEIA = Object.freeze([0.0, 0.008, -0.005])
/** Centro do logotipo gravado no calcanhar da cobertura (modelo/palmilha.py, FRACAO_LOGOTIPO). */
const PONTO_LOGOTIPO = Object.freeze([-0.089, 0.012, 0.0])

const ESPACO_CLOSE = Object.freeze({ cobertura: 1, amortecimento: 1.5, base: 1.9 })
const ESPACO_COLMEIA = 6

function focoNaCamada(camada, ponto, espaco) {
  const [focoX, focoY, focoZ] = pontoNaCamadaAberta(camada, ponto, espaco)
  return { focoX, focoY, focoZ }
}

/** Poses nomeadas; os formatos médio e estreito só mudam enquadramento (x, y, tamanho). */
function posesDoFormato(formato) {
  const medio = formato === FORMATOS.medio
  /** Palmilha ao lado do texto (computador e tablet), e não acima dele (celular). */
  const largo = formato !== FORMATOS.estreito
  const topo = {
    x: largo ? 0.36 : 0.02,
    y: largo ? -0.04 : 0.36,
    tamanho: largo ? 0.52 : 0.92,
    rotX: 0.78,
    rotY: -0.95,
    rotZ: 0.3,
    cursor: 1,
    flutuar: 1,
    sombra: 1,
    gesto: 1,
  }
  const escaneamento = {
    x: medio ? 0.48 : largo ? 0.4 : 0,
    y: largo ? 0 : 0.34,
    tamanho: medio ? 0.42 : largo ? 0.46 : 0.9,
    rotX: 1.05,
    rotY: -0.12,
    rotZ: -0.06,
    cursor: 0.35,
    flutuar: 0.3,
    sombra: 0.6,
  }
  const visaoGeral = {
    x: medio ? 0.48 : largo ? 0.26 : 0,
    y: largo ? 0.02 : 0.3,
    tamanho: medio ? 0.42 : largo ? 0.44 : 0.95,
    rotX: 0.38,
    rotY: -0.42,
    rotZ: 0.05,
    cursor: 0.3,
    flutuar: 0.25,
  }
  const close = (camada, ajuste) => ({
    x: largo ? 0.4 : 0,
    y: largo ? 0 : 0.28,
    abertura: 1,
    espaco: ESPACO_CLOSE[camada],
    rotulos: 1,
    cursor: 0.2,
    flutuar: 0.1,
    ...focoNaCamada(camada, PONTO_CLOSE[camada], ESPACO_CLOSE[camada]),
    ...ajuste,
  })
  const aoLado = {
    x: largo ? 0.56 : 0,
    y: largo ? 0.02 : 0.48,
    tamanho: largo ? 0.36 : 0.6,
    rotX: 0.85,
    rotZ: 0.45,
    flutuar: 0.6,
    sombra: 0.5,
  }
  // Personalização: de lado, calcanhar à esquerda, como nos renders dos usos; a escolha do visitante deforma.
  const deLado = {
    x: largo ? 0.4 : 0,
    y: largo ? 0.02 : 0.58,
    tamanho: largo ? 0.46 : 0.8,
    rotX: 0.4,
    cursor: 0.3,
    flutuar: 0.3,
    sombra: 0.6,
    personalizada: 1,
  }
  // Mapa de apoio: vista de cima, calcanhar à esquerda; a zona ativa acende.
  const deCima = {
    x: largo ? -0.3 : 0,
    y: largo ? -0.22 : -0.25,
    tamanho: largo ? 0.46 : 0.9,
    rotX: Math.PI / 2,
    rotZ: -0.05,
    cursor: 0.2,
    flutuar: 0.25,
    zonas: 1,
  }
  const pequena = {
    x: largo ? -0.48 : 0,
    y: largo ? -0.53 : 0.5,
    tamanho: largo ? 0.2 : 0.5,
    rotX: 0.85,
    rotZ: 0.45,
    flutuar: 0.6,
    sombra: 0.5,
  }
  return {
    topo,
    escaneamento,
    visaoGeral,
    deLado,
    deCima,
    pequena,
    foraDeCena: { ...pequena, presenca: 0, flutuar: 0, sombra: 0, cursor: 0 },
    closeCobertura: close('cobertura', { tamanho: 1.9, rotX: 0.85, rotY: -0.35, rotZ: 0.1 }),
    // Rasante: a luz principal passa quase deitada sobre a espuma, para os poros fazerem sombra.
    closeAmortecimento: close('amortecimento', { tamanho: 1.8, rotX: 0.42, rotY: -0.15, rotZ: 0.06, rasante: 1 }),
    // Visto quase de cima, com a ponta à direita: o texto gravado se lê da esquerda para a direita.
    // Meia luz rasante: o baixo-relevo das letras marca sombra sem escurecer o tecido branco.
    closeLogotipo: {
      ...close('cobertura', { rotulos: 0, rasante: 0.6, tamanho: largo ? 3.4 : 5, rotX: 1.12, rotY: 0.06, rotZ: -0.08 }),
      ...focoNaCamada('cobertura', PONTO_LOGOTIPO, ESPACO_CLOSE.cobertura),
    },
    closeBase: close('base', { tamanho: 2.0, rotX: 0.7, rotY: 0.3, rotZ: -0.05 }),
    aoLado,
    aoOutroLado: { ...aoLado, x: largo ? -0.56 : 0 },
    colmeia: {
      x: 0,
      y: 0,
      tamanho: largo ? 6 : 9,
      rotX: 1.32,
      rotZ: 0.35,
      abertura: 1,
      espaco: ESPACO_COLMEIA,
      flutuar: 0,
      cursor: 0.15,
      ...focoNaCamada('base', PONTO_COLMEIA, ESPACO_COLMEIA),
    },
    rodape: {
      x: 0,
      y: largo ? 0.12 : 0.18,
      tamanho: largo ? 0.34 : 0.78,
      rotX: 0.5,
      rotZ: 0.12,
      flutuar: 1,
      sombra: 1,
      cursor: 0.5,
    },
  }
}

/**
 * Roteiro completo para um formato de tela.
 * @param {'largo'|'estreito'} formato
 * @returns {import('./coreografia.js').Roteiro}
 */
export function criarRoteiro(formato) {
  const p = posesDoFormato(formato)
  const aberta = { ...p.visaoGeral, abertura: 1, rotulos: 1, rotY: -0.62 }
  const giroDoLado = (inicio) => [
    [0.1, { ...p.aoLado, rotY: inicio }],
    [0.9, { ...p.aoLado, rotY: inicio + Math.PI }],
  ]
  return {
    topo: [[0.5, p.topo]],
    escaneamento: [
      [0.2, { ...p.escaneamento, material: 0 }],
      [0.32, { ...p.escaneamento, material: 0, rotY: -0.06 }],
      [0.74, { ...p.escaneamento, material: 1, rotY: 0.12 }],
    ],
    personalizacao: [
      [0.1, p.deLado],
      [0.9, { ...p.deLado, rotY: 0.08 }],
    ],
    camadas: [
      [0.111, p.visaoGeral],
      [0.222, aberta],
      [0.302, p.closeCobertura],
      [0.364, { ...p.closeCobertura, rotY: p.closeCobertura.rotY + 0.12 }],
      [0.427, p.closeLogotipo],
      [0.484, { ...p.closeLogotipo, rotZ: p.closeLogotipo.rotZ + 0.05 }],
      [0.547, p.closeAmortecimento],
      [0.609, { ...p.closeAmortecimento, rotY: p.closeAmortecimento.rotY + 0.1 }],
      [0.671, p.closeBase],
      [0.733, { ...p.closeBase, rotY: p.closeBase.rotY - 0.1 }],
      [0.804, { ...aberta, rotY: -0.3 }],
      [0.889, { ...p.visaoGeral, rotY: -0.2 }],
    ],
    'mapa-de-apoio': [
      [0.15, p.deCima],
      [0.85, { ...p.deCima, rotZ: 0.05 }],
    ],
    'para-quem': giroDoLado(0.4),
    especificacoes: [
      [0.1, { ...p.pequena, rotY: 0.4 }],
      [0.9, { ...p.pequena, rotY: 0.4 + Math.PI * 0.8 }],
    ],
    // Fora de cena até quase o fim da seção: a volta para a chamada começa aí.
    perguntas: [
      [0.1, p.foraDeCena],
      [0.85, p.foraDeCena],
    ],
    manifesto: [
      [0.1, { ...p.aoOutroLado, rotY: 0.4 + Math.PI }],
      [0.9, { ...p.aoOutroLado, rotY: 0.4 + VOLTA }],
    ],
    chamada: [
      [0.15, { ...p.colmeia, rotY: VOLTA + 0.2 }],
      [0.85, { ...p.colmeia, rotY: VOLTA + 0.35, rotZ: p.colmeia.rotZ + 0.12 }],
    ],
    rodape: [
      [0.05, { ...p.rodape, rotY: VOLTA - 0.6 }],
      [0.5, { ...p.rodape, rotY: VOLTA + 1.2 }],
    ],
  }
}

/**
 * Movimento reduzido (D-09): uma pose fixa por seção, trocada sem transição.
 * Na seção das camadas, a vista fica aberta com os rótulos.
 * @param {'largo'|'estreito'} formato
 * @returns {Record<string, import('./coreografia.js').Pose|Partial<import('./coreografia.js').Pose>>}
 */
export function criarPosesFixas(formato) {
  const p = posesDoFormato(formato)
  const parada = { cursor: 0, flutuar: 0 }
  return {
    topo: { ...p.topo, ...parada },
    escaneamento: { ...p.escaneamento, ...parada, material: 1 },
    camadas: { ...p.visaoGeral, ...parada, abertura: 1, rotulos: 1 },
    // Com movimento reduzido a personalização e o mapa de apoio ficam com os renders (a escolha troca a imagem).
    personalizacao: { ...p.foraDeCena, ...parada },
    'mapa-de-apoio': { ...p.foraDeCena, ...parada },
    'para-quem': { ...p.aoLado, ...parada, rotY: 0.4 },
    especificacoes: { ...p.pequena, ...parada, rotY: 0.4 },
    perguntas: { ...p.foraDeCena, ...parada },
    manifesto: { ...p.aoOutroLado, ...parada, rotY: 0.4 },
    chamada: { ...p.colmeia, ...parada },
    rodape: { ...p.rodape, ...parada, rotY: 0.3 },
  }
}

/**
 * Roteiro de uma disposição da página: como montar as poses e as poses fixas do movimento reduzido.
 * @typedef {object} Roteiros
 * @property {(formato: 'largo'|'estreito') => import('./coreografia.js').Roteiro} criar
 * @property {(formato: 'largo'|'estreito') => ReturnType<typeof criarPosesFixas>} posesFixas
 */

/** @type {Roteiros} As amostras: no celular, a palmilha do topo fica acima do texto. */
export const ROTEIRO_DAS_AMOSTRAS = Object.freeze({ criar: criarRoteiro, posesFixas: criarPosesFixas })

/** No celular, a página real mantém o texto do topo antes da imagem (como sem 3D), então a palmilha desce para onde a imagem fica. */
const Y_DO_TOPO_NO_CELULAR_DA_PAGINA = -0.5

function topoDaPagina(formato, topo) {
  return formato === FORMATOS.estreito ? { ...topo, y: Y_DO_TOPO_NO_CELULAR_DA_PAGINA } : topo
}

/** @type {Roteiros} A página real: só o enquadramento do topo no celular muda em relação às amostras. */
export const ROTEIRO_DA_PAGINA = Object.freeze({
  criar(formato) {
    const roteiro = criarRoteiro(formato)
    return { ...roteiro, topo: roteiro.topo.map(([fracao, pose]) => [fracao, topoDaPagina(formato, pose)]) }
  },
  posesFixas(formato) {
    const fixas = criarPosesFixas(formato)
    return { ...fixas, topo: topoDaPagina(formato, fixas.topo) }
  },
})
