import { POSE_BASE } from '../src/3d/cena/coreografia.js'
import { pontoNaCamadaAberta } from '../src/3d/cena/explosao.js'

/**
 * O que a página de render fotografa: a pose da palmilha (mesmos campos da experiência 3D) e, quando preciso,
 * quais camadas aparecem, o alvo de deformação do uso e se as zonas do mapa de apoio ficam acesas.
 * Puro (sem three.js). Fotografia estática: sem cursor, sem flutuação, sem sombra de contato.
 *
 * @typedef {object} Cena
 * @property {import('../src/3d/cena/coreografia.js').Pose} pose
 * @property {string[]} [camadas] só estas camadas ficam visíveis (padrão: as três)
 * @property {'uso_corrida'|'uso_trabalho'} [uso] alvo de deformação a 100% (padrão: dia a dia, sem alvo)
 * @property {boolean} [zonas] acende calcanhar, arco e antepé
 */

const FIXA = { cursor: 0, flutuar: 0, sombra: 0 }
const pose = (campos) => ({ ...POSE_BASE, ...FIXA, ...campos })

/** Pontos de interesse (m, espaço da palmilha; calcanhar em −x), os mesmos do roteiro da página. */
const PONTO_ARCO = Object.freeze([0.0, 0.006, 0.0])
const PONTO_LOGOTIPO = Object.freeze([-0.089, 0.012, 0.0])

const focoNaCamada = (camada, ponto, espaco) => {
  const [focoX, focoY, focoZ] = pontoNaCamadaAberta(camada, ponto, espaco)
  return { focoX, focoY, focoZ }
}

/** Vista de lado dos usos: quase de perfil, calcanhar à esquerda, para o arco e a concha aparecerem. */
const VISTA_DO_USO = { x: -0.02, tamanho: 0.78, rotX: 0.4, rotY: 0, rotZ: 0 }
/** Vista de cima: a face de cima de frente para a câmera, calcanhar à esquerda. */
const VISTA_DE_CIMA = { tamanho: 1.15, rotX: Math.PI / 2, rotY: 0, rotZ: 0 }

/** @type {Readonly<Record<string, Cena>>} */
export const CENAS = Object.freeze({
  topo: { pose: pose({ x: -0.1, y: 0.05, tamanho: 0.82, rotX: 0.78, rotY: -0.95, rotZ: 0.3 }) },
  'explodida-montada': { pose: pose({ tamanho: 0.82, rotX: 0.38, rotY: -0.5, rotZ: 0.05, focoY: 0.03 }) },
  'explodida-aberta': { pose: pose({ tamanho: 0.72, rotX: 0.38, rotY: -0.62, rotZ: 0.05, abertura: 1, focoY: 0 }) },
  'camada-base': { camadas: ['base'], pose: pose({ tamanho: 0.82, rotX: 0.85, rotY: -0.7, rotZ: 0.1 }) },
  'camada-amortecimento': { camadas: ['amortecimento'], pose: pose({ tamanho: 0.82, rotX: 0.85, rotY: -0.7, rotZ: 0.1 }) },
  'camada-cobertura': { camadas: ['cobertura'], pose: pose({ tamanho: 0.82, rotX: 0.85, rotY: -0.7, rotZ: 0.1 }) },
  'detalhe-arco': {
    pose: pose({ tamanho: 2.4, rotX: 0.3, rotY: 0, rotZ: 0, rasante: 0.5, focoX: PONTO_ARCO[0], focoY: PONTO_ARCO[1], focoZ: PONTO_ARCO[2] }),
  },
  'detalhe-calcanhar': {
    pose: pose({ tamanho: 3.4, rotX: 1.12, rotY: 0.06, rotZ: -0.08, rasante: 0.6, ...focoNaCamada('cobertura', PONTO_LOGOTIPO, 1) }),
  },
  'vista-de-cima': { pose: pose(VISTA_DE_CIMA) },
  'mapa-de-apoio': { zonas: true, pose: pose(VISTA_DE_CIMA) },
  'uso-dia-a-dia': { pose: pose(VISTA_DO_USO) },
  'uso-corrida': { uso: 'uso_corrida', pose: pose(VISTA_DO_USO) },
  'uso-trabalho': { uso: 'uso_trabalho', pose: pose(VISTA_DO_USO) },
})

/** Palmilha da imagem de compartilhamento: à direita do quadro, o texto fica à esquerda. */
export const POSE_DO_COMPARTILHAMENTO = pose({ x: 0.42, y: 0, tamanho: 0.56, rotX: 0.78, rotY: -0.95, rotZ: 0.3 })
