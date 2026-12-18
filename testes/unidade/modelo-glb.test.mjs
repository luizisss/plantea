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

const ALVOS_DE_USO = ['uso_corrida', 'uso_trabalho']
const TOLERANCIA_ESPESSURA_ALVO_MM = 1
const TOLERANCIA_COMPRIMENTO_ALVO_M = 0.0001
const TOLERANCIA_CONTATO_M = 0.00001
const FRACAO_ARCO = 0.4
const SUBIDA_MINIMA_ARCO_CORRIDA_MM = 4
const SUBIDA_MINIMA_CONCHA_CORRIDA_MM = 2
const ALARGAMENTO_MINIMO_ANTEPE_TRABALHO_MM = 8
const FRACOES_DO_COMPRIMENTO = Array.from({ length: 19 }, (_, i) => (i + 1) * 0.05)
const FRACOES_DA_LARGURA = [0.25, 0.5, 0.75]
const FORMAS_TESTADAS = [
  ['base', {}],
  ['uso_corrida', { uso_corrida: 1 }],
  ['uso_trabalho', { uso_trabalho: 1 }],
  ['corrida e trabalho juntos', { uso_corrida: 1, uso_trabalho: 1 }],
]

if (!existsSync(CAMINHO_GLB)) {
  throw new Error('public/modelos/palmilha.glb não existe; gere com `npm run modelo`.')
}
// Silencia o aviso das extensões de material (ex.: brilho de tecido), que não importam aqui.
const leitor = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR))
const documento = await leitor.read(fileURLToPath(CAMINHO_GLB))
const nos = documento.getRoot().listNodes()
const noPorNome = new Map(nos.map((no) => [no.getName(), no]))
const triangulosPorCamada = formaDoUso({})

/** Triângulos de cada camada com os pesos dos alvos de deformação aplicados: Map nome da camada -> triângulos no mundo. */
function formaDoUso(pesos) {
  return new Map(NOMES_CAMADAS.map((nome) => [nome, triangulosNoMundo(noPorNome.get(nome), pesos)]))
}

/** Posições da primitiva com cada alvo somado ao peso que ele tem em `pesos` (0 se ausente). */
function posicoesDeformadas(primitiva, pesos) {
  const posicoes = Float32Array.from(primitiva.getAttribute('POSITION').getArray())
  for (const alvo of primitiva.listTargets()) {
    const peso = pesos[alvo.getName()] ?? 0
    if (peso === 0) continue
    const deslocamentos = alvo.getAttribute('POSITION').getArray()
    for (let i = 0; i < posicoes.length; i++) posicoes[i] += peso * deslocamentos[i]
  }
  return posicoes
}

/** Triângulos da malha do nó, já na posição do mundo: lista de [a, b, c], cada vértice [x, y, z]. */
function triangulosNoMundo(no, pesos) {
  if (!no?.getMesh()) return []
  const matriz = no.getWorldMatrix()
  const triangulos = []
  for (const primitiva of no.getMesh().listPrimitives()) {
    assert.equal(primitiva.getMode(), MODO_TRIANGULOS)
    const posicoes = posicoesDeformadas(primitiva, pesos)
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

/** Seção transversal da camada nessa fração do comprimento: posição x, vértices a até 3 mm dela, e a largura (z mínimo, máximo e centro). */
function secaoTransversal(triangulos, fracaoComprimento) {
  const { minimo, maximo } = caixaEnvolvente(triangulos)
  const x = minimo[0] + fracaoComprimento * (maximo[0] - minimo[0])
  const vertices = triangulos.flat().filter((vertice) => Math.abs(vertice[0] - x) < 0.003)
  const larguraNaSecao = vertices.map((vertice) => vertice[2])
  const zMinimo = Math.min(...larguraNaSecao)
  const zMaximo = Math.max(...larguraNaSecao)
  return { x, vertices, zMinimo, zMaximo, zCentro: (zMinimo + zMaximo) / 2 }
}

/** Espessura somada (mm) do fundo da base ao topo da cobertura, no centro da largura, nessa fração do comprimento. */
function espessuraSomadaMm(fracaoComprimento, forma = triangulosPorCamada) {
  const base = forma.get('base')
  const { x, zCentro: z } = secaoTransversal(base, fracaoComprimento)

  const fundo = alturasNaVertical(base, x, z)
  const topo = alturasNaVertical(forma.get('cobertura'), x, z)
  assert.ok(fundo.length > 0 && topo.length > 0, `a vertical em x=${x.toFixed(3)} não cruza as camadas`)
  return (Math.max(...topo) - Math.min(...fundo)) * 1000
}

/** Altura (m) do ponto mais alto da cobertura nessa fração do comprimento (a borda, onde o arco e a concha sobem). */
function topoNaBordaM(fracaoComprimento, forma = triangulosPorCamada) {
  const { vertices } = secaoTransversal(forma.get('cobertura'), fracaoComprimento)
  return Math.max(...vertices.map((vertice) => vertice[1]))
}

/** Quanto (mm) o topo da cobertura junto à borda fica acima do topo no centro da largura, nessa fração do comprimento. */
function subidaDaBordaMm(fracaoComprimento, forma = triangulosPorCamada) {
  const cobertura = forma.get('cobertura')
  const { x, zCentro } = secaoTransversal(cobertura, fracaoComprimento)
  const topoNoCentro = alturasNaVertical(cobertura, x, zCentro)
  assert.ok(topoNoCentro.length > 0, `a vertical em x=${x.toFixed(3)} não cruza a cobertura`)
  return (topoNaBordaM(fracaoComprimento, forma) - Math.max(...topoNoCentro)) * 1000
}

/** Largura (mm) da camada nessa fração do comprimento. */
function larguraMm(camada, fracaoComprimento, forma) {
  const { zMinimo, zMaximo } = secaoTransversal(forma.get(camada), fracaoComprimento)
  return (zMaximo - zMinimo) * 1000
}

function comprimentoM(forma) {
  const { minimo, maximo } = caixaEnvolvente([...forma.values()].flat())
  return maximo[0] - minimo[0]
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

test('as três malhas têm os alvos de deformação uso_corrida e uso_trabalho, com esses nomes', () => {
  for (const nome of NOMES_CAMADAS) {
    const alvos = noPorNome.get(nome).getMesh().listPrimitives().flatMap((p) => p.listTargets().map((alvo) => alvo.getName()))
    assert.deepEqual(alvos, ALVOS_DE_USO, `alvos de "${nome}"`)
  }
})

for (const [nomeDaForma, pesos] of FORMAS_TESTADAS.slice(1)) {
  const forma = formaDoUso(pesos)

  test(`espessura somada no calcanhar com ${nomeDaForma} fica em 6 mm ± 1`, () => {
    const espessura = espessuraSomadaMm(FRACAO_CALCANHAR, forma)
    assert.ok(Math.abs(espessura - ESPESSURA_CALCANHAR_MM) <= TOLERANCIA_ESPESSURA_ALVO_MM, `calcanhar ${espessura.toFixed(2)} mm`)
  })

  test(`espessura somada na frente com ${nomeDaForma} fica em 3 mm ± 1`, () => {
    const espessura = espessuraSomadaMm(FRACAO_FRENTE, forma)
    assert.ok(Math.abs(espessura - ESPESSURA_FRENTE_MM) <= TOLERANCIA_ESPESSURA_ALVO_MM, `frente ${espessura.toFixed(2)} mm`)
  })

  test(`o comprimento com ${nomeDaForma} não muda`, () => {
    const diferenca = Math.abs(comprimentoM(forma) - comprimentoM(triangulosPorCamada))
    assert.ok(diferenca <= TOLERANCIA_COMPRIMENTO_ALVO_M, `comprimento mudou ${(diferenca * 1000).toFixed(3)} mm`)
  })
}

for (const [nomeDaForma, pesos] of FORMAS_TESTADAS) {
  test(`as camadas não se atravessam na forma ${nomeDaForma}`, () => {
    const forma = formaDoUso(pesos)
    for (const fracao of FRACOES_DO_COMPRIMENTO) {
      const secao = secaoTransversal(triangulosPorCamada.get('base'), fracao)
      for (const posicaoNaLargura of FRACOES_DA_LARGURA) {
        const z = secao.zMinimo + posicaoNaLargura * (secao.zMaximo - secao.zMinimo)
        const [base, amortecimento, cobertura] = NOMES_CAMADAS.map((nome) => alturasNaVertical(forma.get(nome), secao.x, z))
        const ponto = `x=${(fracao * 100).toFixed(0)}% do comprimento, ${(posicaoNaLargura * 100).toFixed(0)}% da largura`
        assert.ok(base.length && amortecimento.length && cobertura.length, `a vertical não cruza as três camadas em ${ponto}`)
        assert.ok(Math.max(...base) <= Math.min(...amortecimento) + TOLERANCIA_CONTATO_M, `base atravessa o amortecimento em ${ponto}`)
        assert.ok(Math.max(...amortecimento) <= Math.min(...cobertura) + TOLERANCIA_CONTATO_M, `amortecimento atravessa a cobertura em ${ponto}`)
      }
    }
  })
}

test('uso_corrida sobe o arco e afunda a concha em relação à forma base', () => {
  const corrida = formaDoUso({ uso_corrida: 1 })
  const subidaDoArco = (topoNaBordaM(FRACAO_ARCO, corrida) - topoNaBordaM(FRACAO_ARCO)) * 1000
  const subidaDaConcha = subidaDaBordaMm(FRACAO_CONCHA, corrida) - subidaDaBordaMm(FRACAO_CONCHA)
  assert.ok(subidaDoArco >= SUBIDA_MINIMA_ARCO_CORRIDA_MM, `arco subiu ${subidaDoArco.toFixed(2)} mm`)
  assert.ok(subidaDaConcha >= SUBIDA_MINIMA_CONCHA_CORRIDA_MM, `concha subiu ${subidaDaConcha.toFixed(2)} mm`)
})

test('uso_trabalho alarga a frente em relação à forma base', () => {
  const trabalho = formaDoUso({ uso_trabalho: 1 })
  const alargamentos = NOMES_CAMADAS.map((nome) => larguraMm(nome, FRACAO_FRENTE, trabalho) - larguraMm(nome, FRACAO_FRENTE, triangulosPorCamada))
  for (const alargamento of alargamentos) {
    assert.ok(alargamento >= ALARGAMENTO_MINIMO_ANTEPE_TRABALHO_MM, `frente alargou ${alargamento.toFixed(2)} mm`)
  }
})
