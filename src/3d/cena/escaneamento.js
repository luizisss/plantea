import {
  AdditiveBlending,
  Box3,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Plane,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three'
import { cederAPagina } from './ceder.js'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

const PONTOS_POR_CAMADA = Object.freeze({ cobertura: 5000, amortecimento: 2500, base: 3500 })
/** Diâmetro médio do ponto, em metros na cena (o tamanho de cada um varia em volta disto). */
const TAMANHO_DO_PONTO_M = 0.0013
const TAMANHO_RELATIVO = Object.freeze({ minimo: 0.45, maximo: 1.9 })
/** Antes da linha, os pontos flutuam até esta distância da superfície; perto dela, assentam. */
const DISPERSAO_M = 0.0045
/** Faixa à frente da linha em que os pontos assentam no material e esquentam de cor. */
const FAIXA_DE_ASSENTAMENTO_M = 0.022
/** A linha começa e termina um pouco fora da palmilha, para 0 e 1 serem estados puros. */
const MARGEM_DA_LINHA_M = 0.006
const FORA_DE_CENA_M = 1000
/** A inércia chega perto do alvo sem tocá-lo; abaixo disto o estado já conta como puro. */
const TOLERANCIA_ESTADO_PURO = 0.002
/** Fração do percurso em que a linha acende e apaga nas pontas. */
const RAMPA_DA_LINHA = 0.04
/** A lâmina passa um pouco acima e abaixo da palmilha, como um feixe. */
const ALTURA_EXTRA_DA_LAMINA_M = 0.03
const LARGURA_DA_FAIXA_M = 0.008
/** Brilho em volta da linha: faixa larga e fraca, somada à luz (sem pós-processamento). */
const LARGURA_DO_HALO_M = 0.05
const OPACIDADE_DO_HALO = 0.45
/** Cor acima de 1 no núcleo da linha: com a mistura aditiva, o centro estoura para branco. */
const INTENSIDADE_DO_NUCLEO = 2.2
/** Modo leve: fração dos pontos que continua desenhada (a nuvem é amostrada ao acaso, então qualquer prefixo a representa). */
const FRACAO_DE_PONTOS_NO_MODO_LEVE = 0.35

/**
 * Aparência do escaneamento.
 * @typedef {object} AparenciaDoEscaneamento
 * @property {string} pontos       cor dos pontos longe da linha
 * @property {string} pontosQuentes cor dos pontos assentando, junto da linha
 * @property {string} linha        cor da linha de luz
 * @property {'aditiva'|'normal'} mistura aditiva brilha sobre fundo escuro; normal aparece sobre fundo claro
 */

/** Etapas do escaneamento: decidem o que é desenhado (e se há plano de corte, que custa caro na GPU). */
const ETAPA = Object.freeze({ soPontos: 'soPontos', varredura: 'varredura', soMaterial: 'soMaterial' })

const SOMBREADOR_DE_VERTICES = /* glsl */ `
uniform float uLinhaX;
uniform float uFaixa;
uniform float uDispersao;
uniform float uTamanho;
uniform float uEscalaPx;
uniform float uTempo;
attribute vec3 aDesvio;
attribute float aTamanho;
attribute float aFase;
varying float vCalor;
varying float vBrilho;

void main() {
  float adiante = position.x - uLinhaX;
  if (adiante < 0.0) {
    // Atrás da linha o ponto já virou material: fica fora do recorte da tela.
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float assentado = 1.0 - smoothstep(0.0, uFaixa, adiante);
  float respiro = 0.75 + 0.25 * sin(uTempo * 1.3 + aFase);
  vec3 desvio = aDesvio * uDispersao * (1.0 - assentado) * respiro;
  vec4 posicaoNaCamera = modelViewMatrix * vec4(position + desvio, 1.0);
  gl_Position = projectionMatrix * posicaoNaCamera;
  gl_PointSize = max(aTamanho * uTamanho * (1.0 + 0.7 * assentado) * uEscalaPx / -posicaoNaCamera.z, 1.0);
  vCalor = assentado;
  vBrilho = 0.6 + 0.4 * sin(uTempo * 2.1 + aFase * 3.0);
}
`

const SOMBREADOR_DE_FRAGMENTOS = /* glsl */ `
uniform vec3 uCor;
uniform vec3 uCorQuente;
uniform float uOpacidade;
varying float vCalor;
varying float vBrilho;

void main() {
  float raio = length(gl_PointCoord - 0.5) * 2.0;
  float alfa = pow(max(1.0 - raio, 0.0), 1.4) * uOpacidade * mix(vBrilho, 1.0, vCalor);
  if (alfa < 0.004) discard;
  gl_FragColor = vec4(mix(uCor, uCorQuente, vCalor), alfa);
  #include <colorspace_fragment>
}
`

function texturaDaFaixa() {
  const lado = 64
  const tela = document.createElement('canvas')
  tela.width = lado
  tela.height = lado
  const contexto = tela.getContext('2d')
  // Claro no centro, some para os lados (eixo x da textura) e nas pontas (eixo y).
  const degrade = contexto.createLinearGradient(0, 0, lado, 0)
  degrade.addColorStop(0, 'rgba(255,255,255,0)')
  degrade.addColorStop(0.42, 'rgba(255,255,255,0.35)')
  degrade.addColorStop(0.5, 'rgba(255,255,255,1)')
  degrade.addColorStop(0.58, 'rgba(255,255,255,0.35)')
  degrade.addColorStop(1, 'rgba(255,255,255,0)')
  contexto.fillStyle = degrade
  contexto.fillRect(0, 0, lado, lado)
  contexto.globalCompositeOperation = 'destination-in'
  const pontas = contexto.createLinearGradient(0, 0, 0, lado)
  pontas.addColorStop(0, 'rgba(0,0,0,0)')
  pontas.addColorStop(0.15, 'rgba(0,0,0,1)')
  pontas.addColorStop(0.85, 'rgba(0,0,0,1)')
  pontas.addColorStop(1, 'rgba(0,0,0,0)')
  contexto.fillStyle = pontas
  contexto.fillRect(0, 0, lado, lado)
  return new CanvasTexture(tela)
}

/** Pontos sobre a superfície da malha, cada um com desvio (para fora da superfície), tamanho e fase próprios. */
function amostrarPontos(malha, quantidade) {
  const amostrador = new MeshSurfaceSampler(malha).build()
  const ponto = new Vector3()
  const normal = new Vector3()
  const posicoes = new Float32Array(quantidade * 3)
  const desvios = new Float32Array(quantidade * 3)
  const tamanhos = new Float32Array(quantidade)
  const fases = new Float32Array(quantidade)
  for (let i = 0; i < quantidade; i++) {
    amostrador.sample(ponto, normal)
    ponto.toArray(posicoes, i * 3)
    normal.multiplyScalar(MathUtils.randFloat(0.3, 1)).toArray(desvios, i * 3)
    // Muitos pontos pequenos e poucos grandes, como numa nuvem de escaneamento.
    tamanhos[i] = MathUtils.lerp(TAMANHO_RELATIVO.minimo, TAMANHO_RELATIVO.maximo, Math.random() ** 2.2)
    fases[i] = Math.random() * Math.PI * 2
  }
  const geometria = new BufferGeometry()
  geometria.setAttribute('position', new Float32BufferAttribute(posicoes, 3))
  geometria.setAttribute('aDesvio', new Float32BufferAttribute(desvios, 3))
  geometria.setAttribute('aTamanho', new Float32BufferAttribute(tamanhos, 1))
  geometria.setAttribute('aFase', new Float32BufferAttribute(fases, 1))
  return geometria
}

/** @param {AparenciaDoEscaneamento} aparencia */
function criarMaterialDosPontos(aparencia) {
  const aditiva = aparencia.mistura === 'aditiva'
  return new ShaderMaterial({
    uniforms: {
      uLinhaX: { value: -FORA_DE_CENA_M },
      uFaixa: { value: FAIXA_DE_ASSENTAMENTO_M },
      uDispersao: { value: DISPERSAO_M },
      uTamanho: { value: TAMANHO_DO_PONTO_M },
      uEscalaPx: { value: 1 },
      uTempo: { value: 0 },
      uCor: { value: new Color(aparencia.pontos) },
      uCorQuente: { value: new Color(aparencia.pontosQuentes) },
      uOpacidade: { value: aditiva ? 0.9 : 1 },
    },
    vertexShader: SOMBREADOR_DE_VERTICES,
    fragmentShader: SOMBREADOR_DE_FRAGMENTOS,
    transparent: true,
    depthWrite: false,
    blending: aditiva ? AdditiveBlending : NormalBlending,
  })
}

function criarLinhaDeLuz(caixa, cor) {
  const comprimento = caixa.max.z - caixa.min.z + 0.02
  const altura = caixa.max.y - caixa.min.y
  const textura = texturaDaFaixa()
  const materialAditivo = (corDoMaterial, opacidade) =>
    new MeshBasicMaterial({
      color: corDoMaterial,
      map: textura,
      transparent: true,
      opacity: opacidade,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    })
  const nucleo = materialAditivo(new Color(cor).multiplyScalar(INTENSIDADE_DO_NUCLEO), 1)
  const halo = materialAditivo(new Color(cor), OPACIDADE_DO_HALO)

  const deitada = (largura, material, acima) => {
    const faixa = new Mesh(new PlaneGeometry(largura, comprimento), material)
    faixa.rotation.x = -Math.PI / 2
    faixa.position.y = caixa.max.y + acima
    return faixa
  }
  // Faixas deitadas sobre a palmilha (brilho na superfície) e lâmina em pé (o plano do laser).
  const lamina = new Mesh(new PlaneGeometry(altura + ALTURA_EXTRA_DA_LAMINA_M, comprimento), halo)
  lamina.rotation.set(0, Math.PI / 2, Math.PI / 2)
  lamina.position.y = caixa.min.y + altura / 2
  const linha = new Group()
  linha.add(deitada(LARGURA_DO_HALO_M, halo, 0.001), deitada(LARGURA_DA_FAIXA_M, nucleo, 0.0015), lamina)
  linha.renderOrder = 2
  return { linha, nucleo, halo, materiais: [nucleo, halo], opacidades: [1, OPACIDADE_DO_HALO] }
}

/**
 * Escaneamento (D-05): atrás da linha de luz, o material real; à frente dela, a nuvem de pontos amostrada da
 * superfície de cada camada, que assenta no material quando a linha chega. Os pontos são filhos de cada
 * camada, então acompanham a explosão. O plano de corte do material só existe durante a varredura: medido
 * numa GPU fraca, ele custava cerca de um terço do quadro.
 * @param {import('../modelo/carregar.js').Palmilha} palmilha
 * @param {AparenciaDoEscaneamento} aparencia
 */
export async function criarEscaneamento({ grupo, camadas }, aparencia) {
  const caixa = new Box3().setFromObject(grupo)
  const planoLocal = new Plane(new Vector3(-1, 0, 0), 0)
  const planoDoMaterial = new Plane()
  const tamanhoDoQuadro = new Vector2()

  const materialDosPontos = criarMaterialDosPontos(aparencia)
  const materiaisDasCamadas = Object.values(camadas).map((malha) => malha.material)
  const nuvens = []
  for (const [nome, malha] of Object.entries(camadas)) {
    const nuvem = new Points(amostrarPontos(malha, PONTOS_POR_CAMADA[nome]), materialDosPontos)
    nuvem.onBeforeRender = (renderizador, _cena, camera) => {
      renderizador.getDrawingBufferSize(tamanhoDoQuadro)
      materialDosPontos.uniforms.uEscalaPx.value = tamanhoDoQuadro.y / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)))
    }
    malha.add(nuvem)
    nuvens.push(nuvem)
    // Sortear os pontos das camadas de uma vez só travaria a página.
    await cederAPagina()
  }

  const { linha, nucleo, halo, materiais: materiaisDaLinha, opacidades } = criarLinhaDeLuz(caixa, aparencia.linha)
  grupo.add(linha)

  let etapaAtual = null
  function entrarNaEtapa(etapa) {
    if (etapa === etapaAtual) return
    etapaAtual = etapa
    for (const material of materiaisDasCamadas) {
      material.visible = etapa !== ETAPA.soPontos
      material.clippingPlanes = etapa === ETAPA.varredura ? [planoDoMaterial] : null
    }
    for (const nuvem of nuvens) nuvem.visible = etapa !== ETAPA.soMaterial
    linha.visible = etapa === ETAPA.varredura
  }

  function etapaDoMaterial(material) {
    if (material >= 1 - TOLERANCIA_ESTADO_PURO) return ETAPA.soMaterial
    if (material <= TOLERANCIA_ESTADO_PURO) return ETAPA.soPontos
    return ETAPA.varredura
  }

  /**
   * @param {number} material 0 tudo em pontos … 1 tudo em material
   * @param {number} tempo segundos (os pontos respiram enquanto estão na tela)
   */
  function aplicar(material, tempo) {
    const etapa = etapaDoMaterial(material)
    entrarNaEtapa(etapa)
    materialDosPontos.uniforms.uTempo.value = tempo
    if (etapa !== ETAPA.varredura) {
      materialDosPontos.uniforms.uLinhaX.value = -FORA_DE_CENA_M
      return
    }
    const xDaLinha = MathUtils.lerp(caixa.min.x - MARGEM_DA_LINHA_M, caixa.max.x + MARGEM_DA_LINHA_M, material)
    planoLocal.constant = xDaLinha
    planoDoMaterial.copy(planoLocal).applyMatrix4(grupo.matrixWorld)
    materialDosPontos.uniforms.uLinhaX.value = xDaLinha
    linha.position.x = xDaLinha
    const acender = Math.min(1, material / RAMPA_DA_LINHA, (1 - material) / RAMPA_DA_LINHA)
    materiaisDaLinha.forEach((materialDaLinha, i) => (materialDaLinha.opacity = opacidades[i] * acender))
  }

  /**
   * Compila os sombreadores das três etapas antes do primeiro quadro visível: trocar o plano de corte
   * troca o programa da GPU, e compilar no meio da rolagem daria um engasgo. Entre uma etapa e outra a
   * página volta a responder.
   * @param {{ compilar: () => Promise<unknown>, desenhar: () => void }} palco
   */
  async function prepararSombreadores({ compilar, desenhar }) {
    for (const material of [0, 0.5, 1]) {
      aplicar(material, 0)
      await compilar()
      await cederAPagina()
      desenhar()
      await cederAPagina()
    }
  }

  /** Modo leve: desenha só uma parte dos pontos de cada camada. */
  function reduzirPontos() {
    for (const nuvem of nuvens) {
      nuvem.geometry.setDrawRange(0, Math.ceil(nuvem.geometry.getAttribute('position').count * FRACAO_DE_PONTOS_NO_MODO_LEVE))
    }
  }

  /** Modo leve: pontos e linha em mistura normal, sem o halo (a mistura aditiva custa pixels somados na GPU). */
  function removerBrilhoAditivo() {
    materialDosPontos.blending = NormalBlending
    materialDosPontos.uniforms.uOpacidade.value = 1
    nucleo.blending = NormalBlending
    halo.visible = false
    for (const material of [materialDosPontos, nucleo]) material.needsUpdate = true
  }

  return {
    aplicar,
    prepararSombreadores,
    reduzirPontos,
    removerBrilhoAditivo,
    /** Os pontos estão na tela e se mexem sozinhos (a cena muda mesmo sem rolagem). */
    animado: () => etapaAtual !== ETAPA.soMaterial,
  }
}
