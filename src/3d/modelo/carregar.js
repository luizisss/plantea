import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

/** Camadas da palmilha, de baixo para cima; o nome é o da malha no GLB. */
export const NOMES_CAMADAS = Object.freeze(['base', 'amortecimento', 'cobertura'])

const PREFIXO_ANCORA = 'ancora_'

/**
 * @typedef {{ base: import('three').Object3D, amortecimento: import('three').Object3D, cobertura: import('three').Object3D }} PorCamada
 * @typedef {{ grupo: import('three').Group, camadas: PorCamada, ancoras: PorCamada }} Palmilha
 */

/**
 * Carrega o GLB da palmilha e separa camadas e âncoras pelos nomes do contrato.
 * @param {string} url
 * @returns {Promise<Palmilha>}
 */
export async function carregarPalmilha(url) {
  const gltf = await new GLTFLoader().loadAsync(url)
  return extrairPalmilha(gltf.scene)
}

/**
 * Localiza no grupo importado as três camadas e as três âncoras.
 * Falha nomeando tudo o que faltar, para um GLB fora do contrato não passar em silêncio.
 * @param {import('three').Group} grupo
 * @returns {Palmilha}
 */
export function extrairPalmilha(grupo) {
  const faltando = []
  const buscar = (nome) => {
    const objeto = grupo.getObjectByName(nome)
    if (!objeto) faltando.push(nome)
    return objeto
  }
  const camadas = {}
  const ancoras = {}
  for (const nome of NOMES_CAMADAS) {
    camadas[nome] = buscar(nome)
    ancoras[nome] = buscar(PREFIXO_ANCORA + nome)
  }
  if (faltando.length > 0) {
    throw new Error(`Modelo da palmilha fora do contrato; faltam: ${faltando.join(', ')}`)
  }
  return { grupo, camadas, ancoras }
}
