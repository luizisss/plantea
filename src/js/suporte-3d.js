/** Memória (GB) igual ou abaixo da qual o aparelho começa no modo leve (D-08, item 3). */
const MEMORIA_MINIMA_GB = 2

function temWebGL(criarTela) {
  try {
    const tela = criarTela()
    return Boolean(tela.getContext('webgl2') || tela.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Motivo para a página ficar sem 3D (D-08, item 1), ou `null` se o 3D pode rodar. Só a falta de WebGL
 * tira o 3D; lentidão, economia de dados e pouca memória levam ao modo leve (`motivoParaComecarLeve`).
 * @param {() => { getContext: (tipo: string) => unknown }} [criarTela] cria o canvas de teste (padrão: o do documento)
 * @returns {'sem-webgl'|null}
 */
export function motivoParaFicarSem3d(criarTela = () => document.createElement('canvas')) {
  return temWebGL(criarTela) ? null : 'sem-webgl'
}

/**
 * Motivo para o 3D já começar no modo leve (D-08, item 3), ou `null` se ele começa completo.
 * @param {{ connection?: { saveData?: boolean }, deviceMemory?: number }} [aparelho] padrão: `navigator`
 * @returns {'economia-de-dados'|'pouca-memoria'|null}
 */
export function motivoParaComecarLeve(aparelho = navigator) {
  if (aparelho.connection?.saveData) return 'economia-de-dados'
  if (aparelho.deviceMemory !== undefined && aparelho.deviceMemory <= MEMORIA_MINIMA_GB) return 'pouca-memoria'
  return null
}
