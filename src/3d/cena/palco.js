import { ACESFilmicToneMapping, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/** Lente de fotografia de produto: pouca deformação de perspectiva. */
export const CAMPO_DE_VISAO_GRAUS = 35
const EXPOSICAO = 0.95
const INTENSIDADE_AMBIENTE = 0.7
const PERTO_M = 0.005
const LONGE_M = 20

/**
 * Renderizador, câmera e ambiente de estúdio. Não conhece a palmilha, as luzes nem a rolagem.
 *
 * Sem antisserrilhado por amostragem múltipla (MSAA): medido numa GeForce 210, ele custava mais que
 * desenhar com o dobro de pixels; a densidade adaptativa gasta melhor esse orçamento (bordas mais nítidas
 * em densidade cheia do que com MSAA em densidade reduzida). Em telas de densidade 2 o serrilhado nem aparece.
 * @param {HTMLCanvasElement} canvas
 * @param {{ densidade: number }} opcoes densidade de pixels inicial
 */
export function criarPalco(canvas, { densidade }) {
  const renderizador = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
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

  /** Libera geometrias, materiais e texturas da cena (o renderizador não faz isso sozinho). */
  function liberarCena() {
    const texturas = new Set([ambiente])
    cena.traverse((objeto) => {
      objeto.geometry?.dispose()
      const materiais = [objeto.material ?? []].flat()
      for (const material of materiais) {
        for (const valor of Object.values(material)) if (valor?.isTexture) texturas.add(valor)
        for (const { value } of Object.values(material.uniforms ?? {})) if (value?.isTexture) texturas.add(value)
        material.dispose()
      }
    })
    for (const textura of texturas) textura.dispose()
  }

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
    /** Compila os programas da cena como ela está agora; a página continua respondendo enquanto a GPU trabalha. */
    compilar: () => renderizador.compileAsync(cena, camera),
    /** Libera a cena e devolve o contexto WebGL ao navegador (modo sem 3D, D-08). */
    destruir() {
      liberarCena()
      renderizador.dispose()
      renderizador.forceContextLoss()
    },
  }
}
