const QUADROS_POR_SEGUNDO_MINIMOS = 50
const JANELA_S = 1
const FATOR_DE_REDUCAO = 0.8
/** O primeiro segundo tem compilação de shaders e envio de texturas; não conta. */
const AQUECIMENTO_S = 1

/**
 * Densidade de pixels adaptativa: quando a placa de vídeo não segura a taxa de quadros, a cena passa a
 * ser desenhada com menos pixels (mais suave para a GPU, um pouco menos nítida). Só desce, nunca sobe
 * de volta, para não ficar oscilando entre dois tamanhos. Puro: quem usa aplica o valor no renderizador.
 * @param {{ inicial: number, minima: number }} limites densidade de pixels
 */
export function criarDensidadeAdaptativa({ inicial, minima }) {
  let densidade = inicial
  let tempoTotal = 0
  let tempoNaJanela = 0
  let quadrosNaJanela = 0

  /**
   * Registra um quadro.
   * @param {number} dt segundos desde o quadro anterior
   * @returns {number|null} a nova densidade, quando ela muda; senão null
   */
  function registrarQuadro(dt) {
    tempoTotal += dt
    if (tempoTotal < AQUECIMENTO_S) return null
    tempoNaJanela += dt
    quadrosNaJanela += 1
    if (tempoNaJanela < JANELA_S) return null
    const quadrosPorSegundo = quadrosNaJanela / tempoNaJanela
    tempoNaJanela = 0
    quadrosNaJanela = 0
    if (quadrosPorSegundo >= QUADROS_POR_SEGUNDO_MINIMOS || densidade <= minima) return null
    densidade = Math.max(minima, densidade * FATOR_DE_REDUCAO)
    return densidade
  }

  return { registrarQuadro, densidade: () => densidade }
}
