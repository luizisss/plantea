/** Abaixo desta média nos primeiros segundos, a página sai do 3D (D-08, item 5). */
export const QUADROS_POR_SEGUNDO_MINIMOS = 40
/** Janela da média (D-08: os 3 primeiros segundos de laço). */
const JANELA_S = 3
/** O primeiro meio segundo tem compilação de shaders e envio de texturas: não representa a cena rodando. */
const AQUECIMENTO_S = 0.5

/**
 * Média de quadros nos primeiros segundos de laço, decidida uma vez só. Puro: quem usa decide o que
 * fazer com o resultado (sair do 3D ou só registrar).
 * @param {{ minimo?: number }} [opcoes] quadros por segundo mínimos (padrão 40)
 */
export function criarMonitorDeQuadros({ minimo = QUADROS_POR_SEGUNDO_MINIMOS } = {}) {
  let tempoTotal = 0
  let tempoMedido = 0
  let quadrosMedidos = 0
  /** @type {{ media: number, abaixo: boolean } | null} */
  let resultado = null

  /**
   * Registra o intervalo até um quadro desenhado.
   * @param {number} dt segundos desde o quadro desenhado anterior
   * @returns {{ media: number, abaixo: boolean } | null} o resultado no quadro em que a janela fecha; senão null
   */
  function registrarQuadro(dt) {
    if (resultado) return null
    tempoTotal += dt
    if (tempoTotal <= AQUECIMENTO_S) return null
    tempoMedido += dt
    quadrosMedidos += 1
    if (tempoMedido < JANELA_S) return null
    const media = quadrosMedidos / tempoMedido
    resultado = { media, abaixo: media < minimo }
    return resultado
  }

  return { registrarQuadro, resultado: () => (resultado ? { ...resultado } : null) }
}
