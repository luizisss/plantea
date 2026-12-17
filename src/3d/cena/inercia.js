/**
 * Inércia das referências: o valor atual persegue o alvo a cada quadro.
 * O fator independe da taxa de quadros: k é a fração percorrida num quadro a 60 fps.
 */
export const INERCIA = Object.freeze({ camera: 0.06, objeto: 0.1, cursor: 0.12 })

/** Um salto longo (aba voltando do segundo plano) não pode virar um teletransporte. */
export const DT_MAXIMO_S = 0.1

const QUADROS_POR_SEGUNDO_DE_REFERENCIA = 60

/**
 * @param {number} k fração por quadro a 60 fps (0 a 1)
 * @param {number} dt segundos desde o quadro anterior
 */
export function fatorDeInercia(k, dt) {
  const dtLimitado = Math.min(Math.max(dt, 0), DT_MAXIMO_S)
  return 1 - Math.pow(1 - k, dtLimitado * QUADROS_POR_SEGUNDO_DE_REFERENCIA)
}

/** @param {number} atual @param {number} alvo @param {number} fator */
export function perseguir(atual, alvo, fator) {
  return atual + (alvo - atual) * fator
}
