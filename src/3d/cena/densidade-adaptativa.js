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

/** Teto da densidade: acima disto o olho não vê diferença e a GPU paga por ela. */
const DENSIDADE_PLENA = 2
/** A cena não tem MSAA: numa tela comum, desenhar com o dobro da densidade e reduzir é o que alisa as bordas. */
const SUPERAMOSTRAGEM = 2
/** Teto de pixels da superamostragem (uma tela 4K), para monitores grandes não pagarem quatro vezes isso. */
const PIXELS_MAXIMOS = 3840 * 2160

/**
 * Densidade em que a cena começa numa janela: a que alisa as bordas, dentro dos tetos, e nunca abaixo da própria tela
 * (até a densidade plena). O zoom do navegador muda `densidadeDaTela` e o tamanho da janela.
 * @param {{ largura: number, altura: number, densidadeDaTela: number }} janela medidas em px de CSS
 */
export function densidadeIdeal({ largura, altura, densidadeDaTela }) {
  const semSuperamostragem = Math.min(densidadeDaTela, DENSIDADE_PLENA)
  const tetoDePixels = Math.sqrt(PIXELS_MAXIMOS / (largura * altura))
  return Math.max(semSuperamostragem, Math.min(densidadeDaTela * SUPERAMOSTRAGEM, DENSIDADE_PLENA, tetoDePixels))
}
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

  /** Uma placa muito abaixo da meta desce de uma vez o que falta (o custo cresce com o quadrado da densidade). */
  function descer(quadrosPorSegundo) {
    densidadeQueFalhou = densidade
    janelasDesdeAFalha = 0
    janelasBoas = 0
    densidade = Math.max(minima, densidade * Math.min(FATOR_DO_PASSO, Math.sqrt(quadrosPorSegundo / QUADROS_POR_SEGUNDO_PARA_SUBIR)))
    return densidade
  }

  function subidaPermitida() {
    const subida = Math.min(inicial, densidade / FATOR_DO_PASSO)
    const emQuarentena = janelasDesdeAFalha < JANELAS_DE_QUARENTENA && subida >= densidadeQueFalhou - FOLGA
    return subida > densidade + FOLGA && !emQuarentena ? subida : null
  }

  function avaliarJanela(quadrosPorSegundo) {
    janelasDesdeAFalha += 1
    if (quadrosPorSegundo < QUADROS_POR_SEGUNDO_PARA_DESCER) return densidade > minima + FOLGA ? descer(quadrosPorSegundo) : null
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
