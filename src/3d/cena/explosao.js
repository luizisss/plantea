/**
 * Vista explodida: quanto cada camada se afasta e em que ordem.
 * Puro (sem three.js), para o roteiro e os testes usarem os mesmos números.
 */

/** Deslocamento de cada camada, em metros no espaço da palmilha, com abertura 1 e espaço 1. */
export const DESLOCAMENTO_CAMADAS = Object.freeze({
  cobertura: Object.freeze([0.014, 0.058, 0]),
  amortecimento: Object.freeze([0, 0, 0]),
  base: Object.freeze([-0.014, -0.058, 0]),
})

/** Inclinação passageira (rad) de cada camada no meio do movimento; some quando ela chega. */
export const BALANCO_CAMADAS = Object.freeze({ cobertura: 0.09, amortecimento: -0.05, base: -0.07 })

/** Ordem da cascata: a cobertura sai primeiro, a base por último. */
export const ORDEM_DA_CASCATA = Object.freeze(['cobertura', 'amortecimento', 'base'])

const ACELERACAO_CASCATA = 1.3
const ATRASO_POR_CAMADA = 0.15

export function limitar01(valor) {
  return Math.min(Math.max(valor, 0), 1)
}

/** Suavização entrada-saída (cúbica). */
export function suavizar(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/**
 * Progresso (0 a 1) de uma camada para a abertura geral; cada camada começa um pouco depois da anterior
 * e todas chegam juntas a 1 quando a abertura é 1.
 * @param {number} abertura 0 fechada … 1 aberta
 * @param {'cobertura'|'amortecimento'|'base'} camada
 */
export function progressoDaCamada(abertura, camada) {
  const ordem = ORDEM_DA_CASCATA.indexOf(camada)
  if (ordem < 0) throw new Error(`Camada desconhecida: ${camada}`)
  return suavizar(limitar01(abertura * ACELERACAO_CASCATA - ordem * ATRASO_POR_CAMADA))
}

/**
 * Posição de um ponto da camada (espaço da palmilha) com a camada totalmente aberta.
 * Serve para o roteiro mirar a câmera numa camada já afastada.
 * @param {'cobertura'|'amortecimento'|'base'} camada
 * @param {readonly number[]} ponto [x, y, z] em metros
 * @param {number} espaco multiplicador do afastamento
 */
export function pontoNaCamadaAberta(camada, ponto, espaco) {
  const deslocamento = DESLOCAMENTO_CAMADAS[camada]
  return ponto.map((valor, eixo) => valor + deslocamento[eixo] * espaco)
}
