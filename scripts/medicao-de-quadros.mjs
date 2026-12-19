// Parte pura do medidor de quadros (D-14): estatística dos intervalos e decisão de aprovação.

/** Critério de aceite de D-14, em cada trecho medido. */
export const LIMITES = Object.freeze({ medianaFpsMinima: 58, p95MsMaximo: 20 })

const MS_POR_SEGUNDO = 1000
const FRACAO_DO_P95 = 0.95

/** Mediana de uma lista de números; 0 para lista vazia. */
export function mediana(valores) {
  if (valores.length === 0) return 0
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  return ordenados.length % 2 === 1 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2
}

/** Percentil pelo método do posto mais próximo (`fracao` entre 0 e 1); 0 para lista vazia. */
export function percentil(valores, fracao) {
  if (valores.length === 0) return 0
  const ordenados = [...valores].sort((a, b) => a - b)
  return ordenados[Math.max(Math.ceil(ordenados.length * fracao) - 1, 0)]
}

/**
 * @param {number[]} intervalosMs intervalos entre quadros de requestAnimationFrame
 * @returns {{ quadros: number, medianaMs: number, medianaFps: number, p95Ms: number }}
 *   `medianaFps` é o fps do intervalo mediano (a mediana dos fps instantâneos é a mesma, a conversão é monótona)
 */
export function resumirIntervalos(intervalosMs) {
  const medianaMs = mediana(intervalosMs)
  return {
    quadros: intervalosMs.length,
    medianaMs: Number(medianaMs.toFixed(2)),
    medianaFps: medianaMs > 0 ? Number((MS_POR_SEGUNDO / medianaMs).toFixed(1)) : 0,
    p95Ms: Number(percentil(intervalosMs, FRACAO_DO_P95).toFixed(2)),
  }
}

/**
 * Decide um trecho: mediana e p95 dentro dos limites e o 3D ainda ligado. Sem quadros medidos, reprova.
 * Modo leve não reprova (a página se rebaixou como projetado em D-08), mas vira aviso.
 * @param {ReturnType<typeof resumirIntervalos>} resumo
 * @param {{ tresDLigado: boolean, degrausLeves: string[] }} pagina
 * @returns {{ aprovado: boolean, motivos: string[], avisos: string[] }}
 */
export function avaliarTrecho(resumo, { tresDLigado, degrausLeves }) {
  const motivos = []
  if (!tresDLigado) motivos.push('a página caiu no modo sem 3D')
  if (resumo.quadros === 0) motivos.push('nenhum quadro medido')
  else {
    if (resumo.medianaFps < LIMITES.medianaFpsMinima) motivos.push(`mediana ${resumo.medianaFps} fps, abaixo de ${LIMITES.medianaFpsMinima}`)
    if (resumo.p95Ms > LIMITES.p95MsMaximo) motivos.push(`p95 ${resumo.p95Ms} ms, acima de ${LIMITES.p95MsMaximo}`)
  }
  const avisos = degrausLeves.length > 0 ? [`modo leve aplicado (${degrausLeves.join(', ')}): os fps são da cena rebaixada`] : []
  return { aprovado: motivos.length === 0, motivos, avisos }
}
