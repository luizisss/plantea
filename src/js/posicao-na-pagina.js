import { ScrollTrigger } from './rolagem.js'

/** Convenção do roteiro: cada seção conta do topo dela no meio da tela até o fim dela no meio da tela. */
export const INICIO_DA_SECAO = 'top center'
export const FIM_DA_SECAO = 'bottom center'

/**
 * Acompanha as seções da história, um ScrollTrigger por seção.
 * A posição na página é a soma dos progressos: a seção de índice i ocupa [i, i + 1].
 * @param {HTMLElement[]} secoes na ordem do HTML
 */
export function acompanharSecoes(secoes) {
  const gatilhos = secoes.map((secao) =>
    ScrollTrigger.create({ trigger: secao, start: INICIO_DA_SECAO, end: FIM_DA_SECAO }),
  )
  return { posicao: () => gatilhos.reduce((soma, gatilho) => soma + gatilho.progress, 0) }
}
