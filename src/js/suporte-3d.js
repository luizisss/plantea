/** Memória (GB) igual ou abaixo da qual o aparelho fica no modo sem 3D (D-08, item 3). */
const MEMORIA_MINIMA_GB = 2

function temWebGL() {
  try {
    const tela = document.createElement('canvas')
    return Boolean(tela.getContext('webgl2') || tela.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Motivo para não carregar o 3D (D-08, itens 1 a 3), ou `null` se ele pode rodar.
 * @returns {'sem-webgl'|'economia-de-dados'|'pouca-memoria'|null}
 */
export function motivoParaFicarSem3d() {
  if (!temWebGL()) return 'sem-webgl'
  if (navigator.connection?.saveData) return 'economia-de-dados'
  if (navigator.deviceMemory !== undefined && navigator.deviceMemory <= MEMORIA_MINIMA_GB) return 'pouca-memoria'
  return null
}
