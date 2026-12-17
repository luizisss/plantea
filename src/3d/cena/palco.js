import {
  ACESFilmicToneMapping,
  DirectionalLight,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/** Lente de fotografia de produto: pouca deformação de perspectiva. */
export const CAMPO_DE_VISAO_GRAUS = 35
const EXPOSICAO = 0.95
const INTENSIDADE_AMBIENTE = 0.7
const PERTO_M = 0.005
const LONGE_M = 20

/** Luz principal (alta, à esquerda): sombreia o relevo dos mapas de normal. */
const LUZ_PRINCIPAL = Object.freeze({ intensidade: 1.8, posicao: [-1.5, 2.5, 1.2] })
/** Luz de recorte (atrás, à direita): desenha a borda das camadas contra o fundo claro. */
const LUZ_DE_RECORTE = Object.freeze({ intensidade: 1.2, posicao: [1.8, 0.8, -1.5] })

/**
 * Renderizador, câmera e luz de estúdio. Não conhece a palmilha nem a rolagem.
 * @param {HTMLCanvasElement} canvas
 * @param {{ densidade: number }} opcoes densidade de pixels inicial
 */
export function criarPalco(canvas, { densidade }) {
  const renderizador = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderizador.outputColorSpace = SRGBColorSpace
  renderizador.toneMapping = ACESFilmicToneMapping
  renderizador.toneMappingExposure = EXPOSICAO
  renderizador.localClippingEnabled = true
  renderizador.setClearColor(0x000000, 0)

  const cena = new Scene()
  const geradorDeAmbiente = new PMREMGenerator(renderizador)
  const ambiente = geradorDeAmbiente.fromScene(new RoomEnvironment(), 0.04).texture
  geradorDeAmbiente.dispose()
  cena.environment = ambiente
  cena.environmentIntensity = INTENSIDADE_AMBIENTE

  for (const { intensidade, posicao } of [LUZ_PRINCIPAL, LUZ_DE_RECORTE]) {
    const luz = new DirectionalLight(0xffffff, intensidade)
    luz.position.set(...posicao)
    cena.add(luz)
  }

  const camera = new PerspectiveCamera(CAMPO_DE_VISAO_GRAUS, 1, PERTO_M, LONGE_M)

  let densidadeAtual = densidade
  function redimensionar() {
    const largura = window.innerWidth
    const altura = window.innerHeight
    renderizador.setPixelRatio(densidadeAtual)
    renderizador.setSize(largura, altura, false)
    camera.aspect = largura / altura
    camera.updateProjectionMatrix()
  }
  redimensionar()

  return {
    renderizador,
    cena,
    camera,
    redimensionar,
    /** @param {number} novaDensidade densidade de pixels */
    definirDensidade(novaDensidade) {
      densidadeAtual = novaDensidade
      redimensionar()
    },
    desenhar: () => renderizador.render(cena, camera),
    destruir() {
      ambiente.dispose()
      renderizador.dispose()
    },
  }
}
