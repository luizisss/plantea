/** No close com luz rasante, o mapa de normal da espuma fica até esta vezes mais forte. */
const GANHO_MAXIMO_DO_RELEVO = 2.6

/**
 * Realce do relevo de um material (mapa de normal) durante a luz rasante: os poros da EVA são rasos e,
 * na luz de estúdio, viram só uma área bege; com a normal mais forte, cada poro marca sombra.
 * @param {import('three').MeshStandardMaterial} material com `normalMap`
 */
export function criarRealceDeRelevo(material) {
  const escalaNormal = material.normalScale.clone()

  /** @param {number} rasante 0 … 1 (campo `rasante` da pose) */
  function aplicar(rasante) {
    material.normalScale.copy(escalaNormal).multiplyScalar(1 + (GANHO_MAXIMO_DO_RELEVO - 1) * rasante)
  }

  return { aplicar }
}
