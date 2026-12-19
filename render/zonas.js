import { Color } from 'three'

/**
 * Zonas do mapa de apoio, em fração do comprimento da palmilha (0 = ponta do calcanhar, 1 = ponta do antepé).
 * Um sombreador de zonas ainda não existe na página; aqui o realce é só do render: a cor do tecido da
 * cobertura é misturada com a cor da zona pela coordenada x do vértice, com borda suave entre elas.
 */
const ZONAS = Object.freeze([
  { nome: 'calcanhar', de: 0.02, ate: 0.27, cor: '#ff6a3d' },
  { nome: 'arco', de: 0.33, ate: 0.6, cor: '#5b4c7a' },
  { nome: 'antepe', de: 0.66, ate: 0.98, cor: '#1f4d3a' },
])
/** Quanto a cor da zona cobre a do tecido (o tecido ainda aparece por baixo, com o logotipo). */
const FORCA_DA_COR = 0.82
/** Largura da borda suave de cada zona, em fração do comprimento. */
const BORDA = 0.025

/**
 * Liga o realce de zonas ao material (`onBeforeCompile`); o interruptor é o uniforme `uZonasAcesas`.
 * @param {import('three').MeshStandardMaterial} material
 * @param {import('three').Box3} caixa limites da palmilha no espaço dela
 * @returns {(acesas: boolean) => void} acende ou apaga as zonas
 */
export function prepararZonas(material, caixa) {
  const uniformes = {
    uZonasAcesas: { value: 0 },
    uXMinimo: { value: caixa.min.x },
    uComprimento: { value: caixa.max.x - caixa.min.x },
  }
  const cores = ZONAS.map((zona) => new Color(zona.cor))
  const limites = ZONAS.map((zona) => `vec3(${zona.de.toFixed(3)}, ${zona.ate.toFixed(3)}, ${BORDA})`)
  const corDe = (i) => `vec3(${cores[i].r.toFixed(4)}, ${cores[i].g.toFixed(4)}, ${cores[i].b.toFixed(4)})`

  material.onBeforeCompile = (sombreador) => {
    Object.assign(sombreador.uniforms, uniformes)
    sombreador.vertexShader = sombreador.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vXLocal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvXLocal = position.x;')
    sombreador.fragmentShader = sombreador.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vXLocal;\nuniform float uZonasAcesas;\nuniform float uXMinimo;\nuniform float uComprimento;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float fracaoX = (vXLocal - uXMinimo) / uComprimento;
        vec3 limites[3] = vec3[3](${limites.join(', ')});
        vec3 coresDasZonas[3] = vec3[3](${[0, 1, 2].map(corDe).join(', ')});
        for (int i = 0; i < 3; i++) {
          float dentro = smoothstep(limites[i].x, limites[i].x + limites[i].z, fracaoX)
            * (1.0 - smoothstep(limites[i].y - limites[i].z, limites[i].y, fracaoX));
          diffuseColor.rgb = mix(diffuseColor.rgb, coresDasZonas[i], dentro * ${FORCA_DA_COR} * uZonasAcesas);
        }`,
      )
  }
  material.needsUpdate = true

  return (acesas) => {
    uniformes.uZonasAcesas.value = acesas ? 1 : 0
  }
}
