import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Plane,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Vector3,
} from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

const PONTOS_POR_CAMADA = Object.freeze({ cobertura: 5000, amortecimento: 2500, base: 3500 })
const TAMANHO_DO_PONTO_M = 0.0011
const COR_DOS_PONTOS = new Color('#5b6270')
const COR_DA_LUZ = new Color('#4d8dff')
/** A linha começa e termina um pouco fora da palmilha, para 0 e 1 serem estados puros. */
const MARGEM_DA_LINHA_M = 0.006
const FORA_DE_CENA_M = 1000
/** A inércia chega perto do alvo sem tocá-lo; abaixo disto o estado já conta como puro. */
const TOLERANCIA_ESTADO_PURO = 0.002
/** Fração do percurso em que a linha acende e apaga nas pontas. */
const RAMPA_DA_LINHA = 0.04
/** A lâmina passa um pouco acima e abaixo da palmilha, como um feixe. */
const ALTURA_EXTRA_DA_LAMINA_M = 0.03
const LARGURA_DA_FAIXA_M = 0.012

function texturaDeDegrade(desenhar) {
  const lado = 64
  const tela = document.createElement('canvas')
  tela.width = lado
  tela.height = lado
  desenhar(tela.getContext('2d'), lado)
  return new CanvasTexture(tela)
}

const texturaDoPonto = () =>
  texturaDeDegrade((contexto, lado) => {
    contexto.beginPath()
    contexto.arc(lado / 2, lado / 2, lado / 2 - 2, 0, Math.PI * 2)
    contexto.fillStyle = '#fff'
    contexto.fill()
  })

/** Faixa clara no centro que some para os lados, no eixo x da textura. */
const texturaDaFaixa = () =>
  texturaDeDegrade((contexto, lado) => {
    const degrade = contexto.createLinearGradient(0, 0, lado, 0)
    degrade.addColorStop(0, 'rgba(255,255,255,0)')
    degrade.addColorStop(0.45, 'rgba(255,255,255,0.55)')
    degrade.addColorStop(0.5, 'rgba(255,255,255,1)')
    degrade.addColorStop(0.55, 'rgba(255,255,255,0.55)')
    degrade.addColorStop(1, 'rgba(255,255,255,0)')
    contexto.fillStyle = degrade
    contexto.fillRect(0, 0, lado, lado)
  })

function amostrarPontos(malha, quantidade) {
  const amostrador = new MeshSurfaceSampler(malha).build()
  const ponto = new Vector3()
  const posicoes = new Float32Array(quantidade * 3)
  for (let i = 0; i < quantidade; i++) {
    amostrador.sample(ponto)
    ponto.toArray(posicoes, i * 3)
  }
  const geometria = new BufferGeometry()
  geometria.setAttribute('position', new Float32BufferAttribute(posicoes, 3))
  return geometria
}

function criarLinhaDeLuz(caixa, textura) {
  const largura = caixa.max.z - caixa.min.z + 0.02
  const altura = caixa.max.y - caixa.min.y
  const material = new MeshBasicMaterial({
    color: COR_DA_LUZ,
    map: textura,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  })
  // Faixa deitada sobre a palmilha (brilho na superfície) e lâmina em pé (o plano do laser).
  const faixa = new Mesh(new PlaneGeometry(LARGURA_DA_FAIXA_M, largura), material)
  faixa.rotation.x = -Math.PI / 2
  faixa.position.y = caixa.max.y + 0.0015
  const lamina = new Mesh(new PlaneGeometry(altura + ALTURA_EXTRA_DA_LAMINA_M, largura), material)
  lamina.rotation.set(0, Math.PI / 2, Math.PI / 2)
  lamina.position.y = caixa.min.y + altura / 2
  const linha = new Group()
  linha.add(faixa, lamina)
  linha.renderOrder = 2
  return { linha, material }
}

/**
 * Escaneamento (D-05): atrás da linha de luz, o material real; à frente dela, a nuvem de pontos
 * amostrada da superfície de cada camada. Os pontos são filhos de cada camada, então acompanham a explosão.
 * @param {import('../modelo/carregar.js').Palmilha} palmilha
 */
export function criarEscaneamento({ grupo, camadas }) {
  const caixa = new Box3().setFromObject(grupo)
  const planoLocalMaterial = new Plane(new Vector3(-1, 0, 0), 0)
  const planoLocalPontos = new Plane(new Vector3(1, 0, 0), 0)
  const planoMaterial = new Plane()
  const planoPontos = new Plane()

  const materialDosPontos = new PointsMaterial({
    color: COR_DOS_PONTOS,
    size: TAMANHO_DO_PONTO_M,
    map: texturaDoPonto(),
    alphaTest: 0.5,
    clippingPlanes: [planoPontos],
  })
  const nuvens = Object.entries(camadas).map(([nome, malha]) => {
    malha.material.clippingPlanes = [planoMaterial]
    const nuvem = new Points(amostrarPontos(malha, PONTOS_POR_CAMADA[nome]), materialDosPontos)
    malha.add(nuvem)
    return nuvem
  })

  const { linha, material: materialDaLinha } = criarLinhaDeLuz(caixa, texturaDaFaixa())
  grupo.add(linha)

  /**
   * Nos estados puros o plano vai para longe: as camadas se deslocam na explosão e não podem ser cortadas.
   * @param {number} material
   */
  function posicaoDaLinha(material) {
    if (material >= 1 - TOLERANCIA_ESTADO_PURO) return FORA_DE_CENA_M
    if (material <= TOLERANCIA_ESTADO_PURO) return -FORA_DE_CENA_M
    const inicio = caixa.min.x - MARGEM_DA_LINHA_M
    const fim = caixa.max.x + MARGEM_DA_LINHA_M
    return inicio + (fim - inicio) * material
  }

  /**
   * @param {number} material 0 tudo em pontos … 1 tudo em material
   */
  function aplicar(material) {
    const xDaLinha = posicaoDaLinha(material)
    planoLocalMaterial.constant = xDaLinha
    planoLocalPontos.constant = -xDaLinha
    planoMaterial.copy(planoLocalMaterial).applyMatrix4(grupo.matrixWorld)
    planoPontos.copy(planoLocalPontos).applyMatrix4(grupo.matrixWorld)

    const soMaterial = xDaLinha === FORA_DE_CENA_M
    const emVarredura = Math.abs(xDaLinha) !== FORA_DE_CENA_M
    for (const nuvem of nuvens) nuvem.visible = !soMaterial
    linha.visible = emVarredura
    linha.position.x = xDaLinha
    materialDaLinha.opacity = Math.min(1, material / RAMPA_DA_LINHA, (1 - material) / RAMPA_DA_LINHA)
  }

  return { aplicar }
}
