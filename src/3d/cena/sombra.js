import { Box3, CanvasTexture, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'

/** Distância da sombra abaixo da palmilha, em fração do comprimento dela na tela. */
const AFASTAMENTO = 0.16
const ACHATAMENTO = 0.16

/** Núcleo escuro e curto (o contato) dentro de uma penumbra larga: define a base sem endurecer a borda. */
function texturaDaSombra() {
  const lado = 128
  const tela = document.createElement('canvas')
  tela.width = lado
  tela.height = lado
  const contexto = tela.getContext('2d')
  const degrade = contexto.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2)
  degrade.addColorStop(0, 'rgba(0,0,0,1)')
  degrade.addColorStop(0.3, 'rgba(0,0,0,0.82)')
  degrade.addColorStop(0.62, 'rgba(0,0,0,0.28)')
  degrade.addColorStop(1, 'rgba(0,0,0,0)')
  contexto.fillStyle = degrade
  contexto.fillRect(0, 0, lado, lado)
  return new CanvasTexture(tela)
}

/**
 * Sombra de contato: uma elipse desfocada voltada para a câmera, logo abaixo da palmilha.
 * Barata (sem mapa de sombra em tempo real, D-14): um só retângulo com textura.
 * @param {Record<string, import('three').Object3D>} camadas
 * @param {{ cor: string, opacidade: number }} aparencia cor da sombra (tingida pelo fundo fica mais natural) e opacidade máxima
 */
export function criarSombraDeContato(camadas, aparencia) {
  const material = new MeshBasicMaterial({
    color: new Color(aparencia.cor),
    map: texturaDaSombra(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const sombra = new Mesh(new PlaneGeometry(1, 1), material)
  sombra.renderOrder = -1
  let ligada = true
  const caixa = new Box3()
  const centro = new Vector3()
  const tamanho = new Vector3()

  /**
   * @param {number} peso 0 … 1 (campo `sombra` da pose)
   * @param {number} elevacao −1 … 1: quanto a palmilha subiu na flutuação (mais alta, sombra mais fraca e larga)
   */
  function atualizar(peso, elevacao) {
    sombra.visible = ligada && peso > 0.01
    if (!sombra.visible) return
    caixa.makeEmpty()
    for (const camada of Object.values(camadas)) caixa.expandByObject(camada)
    caixa.getCenter(centro)
    caixa.getSize(tamanho)
    const largura = tamanho.x * (1 + 0.08 * elevacao)
    sombra.scale.set(largura, largura * ACHATAMENTO, 1)
    sombra.position.set(centro.x, caixa.min.y - tamanho.x * AFASTAMENTO * (1 + 0.25 * elevacao), centro.z - tamanho.z)
    material.opacity = aparencia.opacidade * peso * (1 - 0.25 * elevacao)
  }

  /** Modo leve: a sombra some e não volta na visita. */
  function desligar() {
    ligada = false
    sombra.visible = false
  }

  return { objeto: sombra, atualizar, desligar }
}
