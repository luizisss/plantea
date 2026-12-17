// Inspeção do GLB real gerado por `npm run modelo` (contrato do SDD, Modelo GLB).
// Mede a geometria do arquivo; não confia em números gravados pelo gerador.
import assert from 'node:assert/strict'
import { existsSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Logger, NodeIO } from '@gltf-transform/core'

const CAMINHO_GLB = new URL('../../public/modelos/palmilha.glb', import.meta.url)
const NOMES_CAMADAS = ['base', 'amortecimento', 'cobertura']
const MATERIAL_DA_CAMADA = { base: 'TPU', amortecimento: 'EVA', cobertura: 'Tecido' }
const MODO_TRIANGULOS = 4

const COMPRIMENTO_M = 0.27
const TOLERANCIA_COMPRIMENTO_M = 0.01
const ESPESSURA_CALCANHAR_MM = 6
const ESPESSURA_FRENTE_MM = 3
const TOLERANCIA_ESPESSURA_MM = 0.3
const FRACAO_CALCANHAR = 0.1
const FRACAO_FRENTE = 0.8
const FRACAO_CONCHA = 0.09
const SUBIDA_MINIMA_CONCHA_MM = 10
const DISTANCIA_MINIMA_ANCORAS_M = 0.03
const MAXIMO_TRIANGULOS = 60_000
const MAXIMO_BYTES = 1_500_000

if (!existsSync(CAMINHO_GLB)) {
  throw new Error('public/modelos/palmilha.glb não existe; gere com `npm run modelo`.')
}
// Silencia o aviso das extensões de material (ex.: brilho de tecido), que não importam aqui.
const leitor = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR))
const documento = await leitor.read(fileURLToPath(CAMINHO_GLB))
const nos = documento.getRoot().listNodes()
const noPorNome = new Map(nos.map((no) => [no.getName(), no]))
const triangulosPorCamada = new Map(NOMES_CAMADAS.map((nome) => [nome, triangulosNoMundo(noPorNome.get(nome))]))

/** Triângulos da malha do nó, já na posição do mundo: lista de [a, b, c], cada vértice [x, y, z]. */
function triangulosNoMundo(no) {
  if (!no?.getMesh()) return []
  const matriz = no.getWorldMatrix()
  const triangulos = []
  for (const primitiva of no.getMesh().listPrimitives()) {
    assert.equal(primitiva.getMode(), MODO_TRIANGULOS)
    const posicoes = primitiva.getAttribute('POSITION').getArray()
    const indices = primitiva.getIndices()?.getArray() ?? Array.from({ length: posicoes.length / 3 }, (_, i) => i)
    const vertice = (i) => transformar(matriz, posicoes[3 * i], posicoes[3 * i + 1], posicoes[3 * i + 2])
    for (let i = 0; i < indices.length; i += 3) {
      triangulos.push([vertice(indices[i]), vertice(indices[i + 1]), vertice(indices[i + 2])])
    }
  }
  return triangulos
}

function transformar(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ]
}

function caixaEnvolvente(triangulos) {
  const minimo = [Infinity, Infinity, Infinity]
  const maximo = [-Infinity, -Infinity, -Infinity]
  for (const vertice of triangulos.flat()) {
    for (let eixo = 0; eixo < 3; eixo++) {
      minimo[eixo] = Math.min(minimo[eixo], vertice[eixo])
      maximo[eixo] = Math.max(maximo[eixo], vertice[eixo])
    }
  }
  return { minimo, maximo }
}

/** Alturas (Y, para cima no glTF) em que a vertical por (x, z) cruza os triângulos. */
function alturasNaVertical(triangulos, x, z) {
  const alturas = []
  for (const [a, b, c] of triangulos) {
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
    if (Math.abs(det) < 1e-14) continue
    const pa = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det
    const pb = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det
    const pc = 1 - pa - pb
    if (pa >= 0 && pb >= 0 && pc >= 0) alturas.push(pa * a[1] + pb * b[1] + pc * c[1])
  }
  return alturas
}

/** Seção transversal da camada nessa fração do comprimento: posição x, vértices a até 3 mm dela e z do centro da largura. */
function secaoTransversal(triangulos, fracaoComprimento) {
  const { minimo, maximo } = caixaEnvolvente(triangulos)
  const x = minimo[0] + fracaoComprimento * (maximo[0] - minimo[0])
  const vertices = triangulos.flat().filter((vertice) => Math.abs(vertice[0] - x) < 0.003)
  const larguraNaSecao = vertices.map((vertice) => vertice[2])
  const zCentro = (Math.min(...larguraNaSecao) + Math.max(...larguraNaSecao)) / 2
  return { x, vertices, zCentro }
}

/** Espessura somada (mm) do fundo da base ao topo da cobertura, no centro da largura, nessa fração do comprimento. */
function espessuraSomadaMm(fracaoComprimento) {
  const base = triangulosPorCamada.get('base')
  const { x, zCentro: z } = secaoTransversal(base, fracaoComprimento)

  const fundo = alturasNaVertical(base, x, z)
  const topo = alturasNaVertical(triangulosPorCamada.get('cobertura'), x, z)
  assert.ok(fundo.length > 0 && topo.length > 0, `a vertical em x=${x.toFixed(3)} não cruza as camadas`)
  return (Math.max(...topo) - Math.min(...fundo)) * 1000
}

/** Quanto (mm) o topo da cobertura junto à borda fica acima do topo no centro da largura, nessa fração do comprimento. */
function subidaDaBordaMm(fracaoComprimento) {
  const cobertura = triangulosPorCamada.get('cobertura')
  const { x, vertices, zCentro } = secaoTransversal(cobertura, fracaoComprimento)
  const topoNaBorda = Math.max(...vertices.map((vertice) => vertice[1]))
  const topoNoCentro = alturasNaVertical(cobertura, x, zCentro)
  assert.ok(topoNoCentro.length > 0, `a vertical em x=${x.toFixed(3)} não cruza a cobertura`)
  return (topoNaBorda - Math.max(...topoNoCentro)) * 1000
}

test('tem as três malhas do contrato', () => {
  for (const nome of NOMES_CAMADAS) {
    assert.ok(noPorNome.get(nome)?.getMesh(), `falta a malha "${nome}"`)
  }
})

test('cada camada usa o material do contrato', () => {
  for (const nome of NOMES_CAMADAS) {
    const materiais = noPorNome.get(nome).getMesh().listPrimitives().map((p) => p.getMaterial()?.getName())
    assert.deepEqual(materiais, [MATERIAL_DA_CAMADA[nome]])
  }
})

test('tem as três âncoras do contrato', () => {
  for (const nome of NOMES_CAMADAS) {
    assert.ok(noPorNome.has(`ancora_${nome}`), `falta o vazio "ancora_${nome}"`)
  }
})

test('cada âncora fica na altura da própria camada', () => {
  for (const nome of NOMES_CAMADAS) {
    const ancora = noPorNome.get(`ancora_${nome}`).getWorldTranslation()
    const { minimo, maximo } = caixaEnvolvente(triangulosPorCamada.get(nome))
    assert.ok(ancora[1] >= minimo[1] && ancora[1] <= maximo[1], `ancora_${nome} fora da altura da camada`)
  }
})

test('as âncoras ficam a pelo menos 30 mm uma da outra no plano', () => {
  const posicoes = NOMES_CAMADAS.map((nome) => [nome, noPorNome.get(`ancora_${nome}`).getWorldTranslation()])
  for (const [i, [nomeA, a]] of posicoes.entries()) {
    for (const [nomeB, b] of posicoes.slice(i + 1)) {
      // Plano XZ do glTF (Y é a altura).
      const distancia = Math.hypot(a[0] - b[0], a[2] - b[2])
      assert.ok(distancia >= DISTANCIA_MINIMA_ANCORAS_M, `ancora_${nomeA} e ancora_${nomeB} a ${(distancia * 1000).toFixed(1)} mm`)
    }
  }
})

test('comprimento total é 0,27 m ± 0,01', () => {
  const { minimo, maximo } = caixaEnvolvente([...triangulosPorCamada.values()].flat())
  const comprimento = maximo[0] - minimo[0]
  assert.ok(Math.abs(comprimento - COMPRIMENTO_M) <= TOLERANCIA_COMPRIMENTO_M, `comprimento ${comprimento.toFixed(4)} m`)
})

test('espessura somada no calcanhar é 6 mm ± 0,3', () => {
  const espessura = espessuraSomadaMm(FRACAO_CALCANHAR)
  assert.ok(Math.abs(espessura - ESPESSURA_CALCANHAR_MM) <= TOLERANCIA_ESPESSURA_MM, `calcanhar ${espessura.toFixed(2)} mm`)
})

test('espessura somada na frente é 3 mm ± 0,3', () => {
  const espessura = espessuraSomadaMm(FRACAO_FRENTE)
  assert.ok(Math.abs(espessura - ESPESSURA_FRENTE_MM) <= TOLERANCIA_ESPESSURA_MM, `frente ${espessura.toFixed(2)} mm`)
})

test('a concha do calcanhar sobe pelo menos 10 mm na borda', () => {
  const subida = subidaDaBordaMm(FRACAO_CONCHA)
  assert.ok(subida >= SUBIDA_MINIMA_CONCHA_MM, `concha ${subida.toFixed(2)} mm`)
})

test('tem no máximo 60 mil triângulos', () => {
  const total = [...triangulosPorCamada.values()].reduce((soma, triangulos) => soma + triangulos.length, 0)
  assert.ok(total <= MAXIMO_TRIANGULOS, `${total} triângulos`)
})

test('o arquivo tem no máximo 1,5 MB', () => {
  const bytes = statSync(CAMINHO_GLB).size
  assert.ok(bytes <= MAXIMO_BYTES, `${(bytes / 1024 / 1024).toFixed(2)} MB`)
})
