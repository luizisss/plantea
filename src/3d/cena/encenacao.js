import { Box3, Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { BALANCO_CAMADAS, DESLOCAMENTO_CAMADAS, ORDEM_DA_CASCATA, progressoDaCamada } from './explosao.js'

/** Inclinação máxima pelo cursor (D-06): cerca de 8°. */
export const INCLINACAO_MAXIMA_CURSOR_RAD = MathUtils.degToRad(8)

/** Em telas muito largas, o tamanho passa a ser medido como se a tela tivesse esta proporção. */
const PROPORCAO_UTIL_MAXIMA = 1.6

const FLUTUACAO = Object.freeze({
  amplitude: 0.022, // fração da altura visível
  velocidade: 0.9, // rad/s
  balancoRad: 0.035,
})

/**
 * Aplica uma pose à palmilha e à câmera. Não decide pose nenhuma: só traduz números em transformações.
 * @param {{ palmilha: import('../modelo/carregar.js').Palmilha, camera: import('three').PerspectiveCamera }} partes
 */
export function criarEncenacao({ palmilha, camera }) {
  const { grupo, camadas } = palmilha
  const comprimento = new Box3().setFromObject(grupo).getSize(new Vector3()).x
  const rotacao = new Euler(0, 0, 0, 'XYZ')
  const orientacao = new Quaternion()
  const foco = new Vector3()
  const progressos = { cobertura: 0, amortecimento: 0, base: 0 }
  // Em todo o roteiro a câmera vê a face de cima (rotX > 0). Desenhar de cima para baixo (cobertura
  // primeiro) deixa a GPU descartar pelo teste de profundidade os pixels das camadas escondidas atrás;
  // nos closes, isso era um terço do custo do quadro numa GPU fraca.
  ORDEM_DA_CASCATA.forEach((nome, ordem) => (camadas[nome].renderOrder = ordem))

  function distanciaDaCamera(tamanho) {
    const visivelPorMetro = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * Math.min(camera.aspect, PROPORCAO_UTIL_MAXIMA)
    return comprimento / (tamanho * visivelPorMetro)
  }

  function abrirCamadas(abertura, espaco) {
    for (const [nome, camada] of Object.entries(camadas)) {
      const progresso = progressoDaCamada(abertura, nome)
      progressos[nome] = progresso
      const [dx, dy, dz] = DESLOCAMENTO_CAMADAS[nome]
      camada.position.set(dx * espaco * progresso, dy * espaco * progresso, dz * espaco * progresso)
      camada.rotation.z = BALANCO_CAMADAS[nome] * Math.sin(Math.PI * progresso)
    }
  }

  /**
   * @param {import('./coreografia.js').Pose} pose
   * @param {{ cursorX: number, cursorY: number, tempo: number }} vida cursor em −1 … 1; tempo em segundos
   * @returns {{ elevacao: number, orientacao: Quaternion }} elevacao: −1 … 1, altura atual da flutuação (para a
   *   sombra); orientacao: a da palmilha neste quadro (para a luz rasante), só para leitura
   */
  function aplicar(pose, { cursorX, cursorY, tempo }) {
    const distancia = distanciaDaCamera(pose.tamanho)
    camera.position.set(0, 0, distancia)
    camera.lookAt(0, 0, 0)

    const meiaAltura = distancia * Math.tan(MathUtils.degToRad(camera.fov / 2))
    const meiaLargura = meiaAltura * camera.aspect
    const onda = Math.sin(tempo * FLUTUACAO.velocidade)
    const inclinacao = INCLINACAO_MAXIMA_CURSOR_RAD * pose.cursor

    rotacao.set(
      pose.rotX - cursorY * inclinacao + FLUTUACAO.balancoRad * pose.flutuar * Math.cos(tempo * FLUTUACAO.velocidade * 0.7),
      pose.rotY + cursorX * inclinacao,
      pose.rotZ + FLUTUACAO.balancoRad * pose.flutuar * onda,
    )
    orientacao.setFromEuler(rotacao)
    grupo.quaternion.copy(orientacao)

    abrirCamadas(pose.abertura, pose.espaco)

    foco.set(pose.focoX, pose.focoY, pose.focoZ).applyQuaternion(orientacao)
    grupo.position.set(
      pose.x * meiaLargura - foco.x,
      pose.y * meiaAltura + FLUTUACAO.amplitude * meiaAltura * pose.flutuar * onda - foco.y,
      -foco.z,
    )
    grupo.updateMatrixWorld(true)
    return { elevacao: onda * pose.flutuar, orientacao }
  }

  return {
    aplicar,
    /** Progresso de cada camada na cascata depois do último `aplicar`. */
    progressos: () => ({ ...progressos }),
  }
}
