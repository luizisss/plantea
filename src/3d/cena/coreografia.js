import { limitar01, suavizar } from './explosao.js'

/**
 * Coreografia: transforma a posição na página em pose da palmilha. Puro (sem three.js nem DOM).
 *
 * Posição na página: soma dos progressos (0 a 1) de cada seção, medidos do topo da seção no meio da
 * tela até o fim dela no meio da tela. Assim a seção de índice i ocupa o intervalo [i, i + 1].
 *
 * Pose: todos os campos são números, para serem interpolados e perseguidos (inércia) do mesmo jeito.
 * @typedef {object} Pose
 * @property {number} x        posição do foco na tela, -1 (esquerda) … 1 (direita)
 * @property {number} y        posição do foco na tela, -1 (embaixo) … 1 (em cima)
 * @property {number} tamanho  fração da largura útil da tela ocupada pelo comprimento da palmilha
 * @property {number} rotX     inclinação para a câmera (rad); positivo mostra a face de cima
 * @property {number} rotY     giro em volta do eixo vertical da palmilha (rad)
 * @property {number} rotZ     rolagem lateral (rad)
 * @property {number} abertura 0 montada … 1 camadas afastadas
 * @property {number} espaco   multiplicador da distância entre as camadas abertas
 * @property {number} material 0 nuvem de pontos … 1 material real (posição da linha do escaneamento)
 * @property {number} rotulos  0 … 1, peso dos rótulos das camadas
 * @property {number} cursor   0 … 1, quanto a palmilha inclina seguindo o cursor
 * @property {number} flutuar  0 … 1, oscilação contínua
 * @property {number} sombra   0 … 1, opacidade da sombra de contato
 * @property {number} rasante  0 … 1, luz principal rasante (realça o relevo do material em close)
 * @property {number} focoX   ponto da palmilha (m, espaço dela) colocado em (x, y) na tela
 * @property {number} focoY
 * @property {number} focoZ
 * @property {number} gesto    0 … 1, quanto o giro por arrasto do visitante vale (só no topo)
 * @property {number} presenca 0 … 1, escala da palmilha: 0 é fora de cena (e a cena deixa de ser desenhada)
 * @property {number} personalizada 0 … 1, quanto a forma de uso escolhida deforma a palmilha (só na personalização)
 * @property {number} zonas    0 … 1, quanto a zona ativa do mapa de apoio acende (só no mapa de apoio)
 * @property {number} usoCorrida  0 … 1, peso do alvo de deformação `uso_corrida`
 * @property {number} usoTrabalho 0 … 1, peso do alvo de deformação `uso_trabalho`
 * @property {number} zonaArco      0 … 1, brilho da zona do arco
 * @property {number} zonaCalcanhar 0 … 1, brilho da zona do calcanhar
 * @property {number} zonaAntepe    0 … 1, brilho da zona do antepé
 *
 * Os cinco últimos campos nunca vêm do roteiro: a experiência os deriva da escolha do visitante
 * (`escolhas.js`) e dos pesos `personalizada` e `zonas` da pose, para terem a mesma inércia dos demais.
 */

/** @type {Readonly<Pose>} */
export const POSE_BASE = Object.freeze({
  x: 0,
  y: 0,
  tamanho: 0.5,
  rotX: 0.5,
  rotY: 0,
  rotZ: 0,
  abertura: 0,
  espaco: 1,
  material: 1,
  rotulos: 0,
  cursor: 0.25,
  flutuar: 0.4,
  sombra: 0,
  rasante: 0,
  focoX: 0,
  focoY: 0.008,
  focoZ: 0,
  gesto: 0,
  presenca: 1,
  personalizada: 0,
  zonas: 0,
  usoCorrida: 0,
  usoTrabalho: 0,
  zonaArco: 0,
  zonaCalcanhar: 0,
  zonaAntepe: 0,
})

/** O zoom é percebido em proporção: interpolar o tamanho em escala logarítmica dá um avanço constante. */
const CAMPOS_LOGARITMICOS = new Set(['tamanho'])

function interpolar(a, b, t) {
  return a + (b - a) * t
}

/**
 * @param {Pose} origem
 * @param {Pose} destino
 * @param {number} t 0 … 1
 * @returns {Pose}
 */
export function interpolarPoses(origem, destino, t) {
  const pose = {}
  for (const campo of Object.keys(POSE_BASE)) {
    pose[campo] = CAMPOS_LOGARITMICOS.has(campo)
      ? Math.exp(interpolar(Math.log(origem[campo]), Math.log(destino[campo]), t))
      : interpolar(origem[campo], destino[campo], t)
  }
  return pose
}

/**
 * @typedef {{ em: number, pose: Pose }} Quadro   em: posição na página (índice da seção + fração)
 * @typedef {Record<string, Array<[number, Partial<Pose>]>>} Roteiro  por seção: [fração da seção, pose]
 */

/**
 * Converte o roteiro (por nome de seção) em quadros na ordem em que as seções aparecem na página.
 * @param {string[]} secoesNaPagina nomes das seções, na ordem do HTML
 * @param {Roteiro} roteiro
 * @returns {Quadro[]}
 */
export function montarQuadros(secoesNaPagina, roteiro) {
  const semRoteiro = secoesNaPagina.filter((nome) => !roteiro[nome])
  if (semRoteiro.length > 0) throw new Error(`Seções sem pose no roteiro: ${semRoteiro.join(', ')}`)
  return secoesNaPagina.flatMap((nome, indice) =>
    roteiro[nome].map(([fracao, pose]) => ({ em: indice + fracao, pose: { ...POSE_BASE, ...pose } })),
  )
}

/**
 * Pose na posição dada; entre dois quadros, interpolação suavizada. Antes do primeiro e depois do
 * último quadro, a pose fica parada. Como depende só da posição, a ida e a volta dão o mesmo valor.
 * @param {Quadro[]} quadros em ordem crescente de `em`
 * @param {number} posicao
 * @returns {Pose}
 */
export function poseNaPosicao(quadros, posicao) {
  if (quadros.length === 0) return { ...POSE_BASE }
  const seguinte = quadros.findIndex((quadro) => quadro.em > posicao)
  if (seguinte === 0) return { ...quadros[0].pose }
  if (seguinte < 0) return { ...quadros.at(-1).pose }
  const anterior = quadros[seguinte - 1]
  const proximo = quadros[seguinte]
  const t = limitar01((posicao - anterior.em) / (proximo.em - anterior.em))
  return interpolarPoses(anterior.pose, proximo.pose, suavizar(t))
}

/**
 * Diferença entre duas poses acima da tolerância em algum campo (o tamanho conta em proporção, como o zoom
 * é percebido). Serve para não redesenhar a cena quando ela já assentou.
 * @param {Pose} a
 * @param {Pose} b
 * @param {number} tolerancia
 */
export function posesDiferentes(a, b, tolerancia) {
  return Object.keys(POSE_BASE).some((campo) => {
    const escala = CAMPOS_LOGARITMICOS.has(campo) ? Math.max(Math.abs(b[campo]), Number.EPSILON) : 1
    return Math.abs(a[campo] - b[campo]) / escala > tolerancia
  })
}

/**
 * Índice da seção em que a posição está (a última, se já passou do fim).
 * @param {number} posicao
 * @param {number} totalDeSecoes
 */
export function secaoNaPosicao(posicao, totalDeSecoes) {
  return Math.min(Math.max(Math.floor(posicao), 0), totalDeSecoes - 1)
}

/**
 * Etapa ativa dentro de uma seção: a de intervalo [de, ate) que contém a fração.
 * @param {Record<string, [number, number]>} etapas
 * @param {number} fracao progresso da seção (0 a 1)
 * @returns {string|null}
 */
export function etapaNaFracao(etapas, fracao) {
  const ativa = Object.entries(etapas).find(([, [de, ate]]) => fracao >= de && fracao < ate)
  return ativa ? ativa[0] : null
}
