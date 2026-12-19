/**
 * O que o visitante escolhe na página (uso da palmilha, zona do mapa de apoio) vira campos da pose.
 * Puro (sem three.js nem DOM).
 */

export const USOS = Object.freeze({ diaADia: 'dia-a-dia', corrida: 'corrida', trabalho: 'trabalho' })
export const ZONAS_DO_MAPA = Object.freeze({ arco: 'arco', calcanhar: 'calcanhar', antepe: 'antepe' })

/**
 * Campos de pose que dependem das escolhas. O dia a dia é a forma base, sem alvo de deformação.
 * @param {{ personalizada: number, zonas: number }} pose pesos da pose no ponto da página
 * @param {{ uso: string, zona: string|null }} escolhas
 * @returns {Pick<import('./coreografia.js').Pose, 'usoCorrida'|'usoTrabalho'|'zonaArco'|'zonaCalcanhar'|'zonaAntepe'>}
 */
export function camposDasEscolhas({ personalizada, zonas }, { uso, zona }) {
  return {
    usoCorrida: uso === USOS.corrida ? personalizada : 0,
    usoTrabalho: uso === USOS.trabalho ? personalizada : 0,
    zonaArco: zona === ZONAS_DO_MAPA.arco ? zonas : 0,
    zonaCalcanhar: zona === ZONAS_DO_MAPA.calcanhar ? zonas : 0,
    zonaAntepe: zona === ZONAS_DO_MAPA.antepe ? zonas : 0,
  }
}
