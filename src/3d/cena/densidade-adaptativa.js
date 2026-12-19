/** Abaixo disto numa janela, a densidade desce um passo. */
const QUADROS_POR_SEGUNDO_PARA_DESCER = 50
/** Com tudo isto em várias janelas seguidas, ela sobe um passo (há folga de GPU de sobra). */
const QUADROS_POR_SEGUNDO_PARA_SUBIR = 58
const JANELAS_BOAS_PARA_SUBIR = 5
/**
 * Depois de uma descida, a densidade que falhou fica proibida por este número de janelas: sem isso,
 * subiria e desceria de novo a cada poucos segundos, e cada troca de tamanho do canvas é um engasgo.
 */
const JANELAS_DE_QUARENTENA = 10
const JANELA_S = 1
const FATOR_DO_PASSO = 0.8
/** O primeiro segundo tem compilação de shaders e envio de texturas; não conta. */
const AQUECIMENTO_S = 1
const FOLGA = 1e-9

/**
 * Densidade de pixels adaptativa: quando a placa de vídeo não segura a taxa de quadros, a cena passa a
 * ser desenhada com menos pixels (mais suave para a GPU, um pouco menos nítida); quando sobra folga por
 * alguns segundos, ela volta a subir, sem passar da inicial nem voltar logo a um valor que acabou de falhar.
 * Puro: quem usa aplica o valor no renderizador.
 * @param {{ inicial: number, minima: number }} limites densidade de pixels
 */
export function criarDensidadeAdaptativa({ inicial, minima }) {
  let densidade = inicial
  let tempoTotal = 0
  let tempoNaJanela = 0
  let quadrosNaJanela = 0
  let janelasBoas = 0
  let densidadeQueFalhou = Infinity
  let janelasDesdeAFalha = 0
  let fixadaNaMinima = false

  function descer() {
    densidadeQueFalhou = densidade
    janelasDesdeAFalha = 0
    janelasBoas = 0
    densidade = Math.max(minima, densidade * FATOR_DO_PASSO)
    return densidade
  }

  function subidaPermitida() {
    const subida = Math.min(inicial, densidade / FATOR_DO_PASSO)
    const emQuarentena = janelasDesdeAFalha < JANELAS_DE_QUARENTENA && subida >= densidadeQueFalhou - FOLGA
    return subida > densidade + FOLGA && !emQuarentena ? subida : null
  }

  function avaliarJanela(quadrosPorSegundo) {
    janelasDesdeAFalha += 1
    if (quadrosPorSegundo < QUADROS_POR_SEGUNDO_PARA_DESCER) return densidade > minima + FOLGA ? descer() : null
    janelasBoas = quadrosPorSegundo >= QUADROS_POR_SEGUNDO_PARA_SUBIR ? janelasBoas + 1 : 0
    if (janelasBoas < JANELAS_BOAS_PARA_SUBIR) return null
    janelasBoas = 0
    const subida = subidaPermitida()
    if (subida !== null) densidade = subida
    return subida
  }

  /**
   * Registra um quadro.
   * @param {number} dt segundos desde o quadro anterior
   * @returns {number|null} a nova densidade, quando ela muda; senão null
   */
  function registrarQuadro(dt) {
    if (fixadaNaMinima) return null
    tempoTotal += dt
    if (tempoTotal < AQUECIMENTO_S) return null
    tempoNaJanela += dt
    quadrosNaJanela += 1
    if (tempoNaJanela < JANELA_S) return null
    const quadrosPorSegundo = quadrosNaJanela / tempoNaJanela
    tempoNaJanela = 0
    quadrosNaJanela = 0
    return avaliarJanela(quadrosPorSegundo)
  }

  /**
   * Modo leve: desce à densidade mínima e fica nela pelo resto da visita (a adaptação deixa de subir e descer).
   * @returns {number} a densidade mínima, para aplicar no renderizador
   */
  function fixarNaMinima() {
    fixadaNaMinima = true
    densidade = minima
    return densidade
  }

  return { registrarQuadro, fixarNaMinima, densidade: () => densidade }
}
