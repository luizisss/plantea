import { ACESFilmicToneMapping, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three'
import { cederAPagina } from './ceder.js'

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

  const materiaisDe = (objeto) => [objeto.material ?? []].flat()

  function texturasDaCena() {
    const texturas = new Set(cena.environment ? [cena.environment] : [])
    cena.traverse((objeto) => {
      for (const material of materiaisDe(objeto)) {
        for (const valor of Object.values(material)) if (valor?.isTexture) texturas.add(valor)
        for (const { value } of Object.values(material.uniforms ?? {})) if (value?.isTexture) texturas.add(value)
      }
    })
    return texturas
  }

  /** Libera geometrias, materiais e texturas da cena (o renderizador não faz isso sozinho). */
  function liberarCena() {
    for (const textura of texturasDaCena()) textura.dispose()
    cena.traverse((objeto) => {
      objeto.geometry?.dispose()
      for (const material of materiaisDe(objeto)) material.dispose()
    })
  }

  /** Envia as texturas à GPU uma por tarefa: no primeiro desenho iriam todas juntas e travariam a página. */
  async function enviarTexturas() {
    for (const textura of texturasDaCena()) {
      renderizador.initTexture(textura)
      await cederAPagina()
    }
  }

  return {
    renderizador,
    cena,
    camera,
    redimensionar,
    /** @param {import('three').Texture} ambiente ambiente de luz filtrado (`carregarAmbiente`) */
    definirAmbiente(ambiente) {
      cena.environment = ambiente
    },
    /** @param {number} novaDensidade densidade de pixels */
    definirDensidade(novaDensidade) {
      densidadeAtual = novaDensidade
      redimensionar()
    },
    enviarTexturas,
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
