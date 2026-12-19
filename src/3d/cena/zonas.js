import { Color, Vector3 } from 'three'

/**
 * Zonas do mapa de apoio, em fração do comprimento da palmilha (0 = ponta do calcanhar, 1 = ponta do antepé).
 * São faixas do comprimento definidas aqui, sem mudar o GLB: o sombreador da cobertura mistura a cor da zona
 * com a do tecido pela coordenada x do vértice, com borda suave entre elas.
 */
export const ZONAS = Object.freeze({
  calcanhar: Object.freeze({ de: 0.02, ate: 0.27 }),
  arco: Object.freeze({ de: 0.33, ate: 0.6 }),
  antepe: Object.freeze({ de: 0.66, ate: 0.98 }),
})

/** Quanto a cor da zona cobre a do tecido (o tecido ainda aparece por baixo, com o logotipo). */
const FORCA_DA_COR = 0.82
/** Largura da borda suave de cada zona, em fração do comprimento. */
const BORDA = 0.025

const NOMES = Object.freeze(['arco', 'calcanhar', 'antepe'])

const vec3 = (cor) => `vec3(${cor.r.toFixed(4)}, ${cor.g.toFixed(4)}, ${cor.b.toFixed(4)})`
const faixa = ({ de, ate }) => `vec3(${de.toFixed(3)}, ${ate.toFixed(3)}, ${BORDA})`

/**
 * Liga o realce das zonas ao material da cobertura (`onBeforeCompile`).
 * @param {import('three').MeshStandardMaterial} material
 * @param {import('three').Box3} caixa limites da palmilha no espaço dela
 * @param {{ cores: Record<'arco'|'calcanhar'|'antepe', string> }} aparencia cor de cada zona
 * @returns {{ aplicar: (brilhos: { arco: number, calcanhar: number, antepe: number }) => void }}
 *   `aplicar` recebe o brilho de cada zona, de 0 (apagada) a 1 (acesa)
 */
export function criarZonas(material, caixa, { cores }) {
  const uniformes = {
    uZonas: { value: new Vector3() },
    uXMinimo: { value: caixa.min.x },
    uComprimento: { value: caixa.max.x - caixa.min.x },
  }
  const [arco, calcanhar, antepe] = NOMES.map((nome) => ({ faixa: faixa(ZONAS[nome]), cor: vec3(new Color(cores[nome])) }))

  material.onBeforeCompile = (sombreador) => {
    Object.assign(sombreador.uniforms, uniformes)
    sombreador.vertexShader = sombreador.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vXLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXLocal = position.x;')
    sombreador.fragmentShader = sombreador.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vXLocal;
        uniform vec3 uZonas;
        uniform float uXMinimo;
        uniform float uComprimento;
        float dentroDaZona(float fracao, vec3 limites) {
          return smoothstep(limites.x, limites.x + limites.z, fracao) * (1.0 - smoothstep(limites.y - limites.z, limites.y, fracao));
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float fracaoX = (vXLocal - uXMinimo) / uComprimento;
        diffuseColor.rgb = mix(diffuseColor.rgb, ${arco.cor}, dentroDaZona(fracaoX, ${arco.faixa}) * ${FORCA_DA_COR} * uZonas.x);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${calcanhar.cor}, dentroDaZona(fracaoX, ${calcanhar.faixa}) * ${FORCA_DA_COR} * uZonas.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${antepe.cor}, dentroDaZona(fracaoX, ${antepe.faixa}) * ${FORCA_DA_COR} * uZonas.z);`,
      )
  }
  material.needsUpdate = true

  return {
    aplicar(brilhos) {
      uniformes.uZonas.value.set(brilhos.arco, brilhos.calcanhar, brilhos.antepe)
    },
  }
}
