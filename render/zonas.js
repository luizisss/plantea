import { criarZonas } from '../src/3d/cena/zonas.js'

/** Cada zona com a sua cor, para o render do mapa de apoio distingui-las lado a lado. */
const CORES_DO_RENDER = Object.freeze({ calcanhar: '#ff6a3d', arco: '#5b4c7a', antepe: '#1f4d3a' })

/**
 * Realce das três zonas no render: todas acesas ou todas apagadas, com as mesmas faixas do mapa de apoio da página.
 * @param {import('three').MeshStandardMaterial} material
 * @param {import('three').Box3} caixa limites da palmilha no espaço dela
 * @returns {(acesas: boolean) => void} acende ou apaga as zonas
 */
export function prepararZonas(material, caixa) {
  const zonas = criarZonas(material, caixa, { cores: CORES_DO_RENDER })
  return (acesas) => {
    const brilho = acesas ? 1 : 0
    zonas.aplicar({ arco: brilho, calcanhar: brilho, antepe: brilho })
  }
}
