import { Color, DirectionalLight, MathUtils, Vector3 } from 'three'

/** Luz principal (alta, à esquerda): sombreia o relevo dos mapas de normal. */
const LUZ_PRINCIPAL = Object.freeze({ intensidade: 1.8, posicao: Object.freeze([-1.5, 2.5, 1.2]) })
/**
 * Luz rasante, no espaço da palmilha: vem da ponta, quase deitada sobre a superfície, para cada poro
 * fazer sombra. Mais forte que a principal, porque quase toda ela chega de lado.
 */
const LUZ_RASANTE = Object.freeze({ intensidade: 3.4, direcao: Object.freeze([1, 0.16, 0.42]) })
/** Na luz rasante, o ambiente de estúdio diminui: ele ilumina de todos os lados e achata o relevo. */
const AMBIENTE_NA_RASANTE = 0.35
const DISTANCIA_DA_LUZ = 3
/** Luz de recorte (atrás, à direita): desenha a borda das camadas contra o fundo. */
const POSICAO_DO_RECORTE = Object.freeze([1.8, 0.8, -1.5])

/**
 * Luzes da cena: principal, que pode virar rasante, e recorte. Só duas luzes direcionais, sem sombra em
 * tempo real (D-14); a rasante reaproveita a principal em vez de somar uma terceira luz a cada pixel.
 * @param {import('three').Scene} cena com `environment` já definido
 * @param {{ cor: string, intensidade: number }} recorte cor e intensidade da luz de recorte
 */
export function criarIluminacao(cena, recorte) {
  const principal = new DirectionalLight(0xffffff, LUZ_PRINCIPAL.intensidade)
  principal.position.set(...LUZ_PRINCIPAL.posicao)
  const luzDeRecorte = new DirectionalLight(new Color(recorte.cor), recorte.intensidade)
  luzDeRecorte.position.set(...POSICAO_DO_RECORTE)
  cena.add(principal, luzDeRecorte)

  const ambienteNormal = cena.environmentIntensity
  const posicaoNormal = new Vector3(...LUZ_PRINCIPAL.posicao)
  const direcaoRasante = new Vector3(...LUZ_RASANTE.direcao).normalize()
  const posicaoRasante = new Vector3()

  /**
   * @param {number} rasante 0 luz de estúdio … 1 luz rasante (campo `rasante` da pose)
   * @param {import('three').Quaternion} orientacao orientação atual da palmilha
   */
  function aplicar(rasante, orientacao) {
    posicaoRasante.copy(direcaoRasante).applyQuaternion(orientacao).multiplyScalar(DISTANCIA_DA_LUZ)
    principal.position.lerpVectors(posicaoNormal, posicaoRasante, rasante)
    principal.intensity = MathUtils.lerp(LUZ_PRINCIPAL.intensidade, LUZ_RASANTE.intensidade, rasante)
    cena.environmentIntensity = MathUtils.lerp(ambienteNormal, ambienteNormal * AMBIENTE_NA_RASANTE, rasante)
  }

  return { aplicar }
}
