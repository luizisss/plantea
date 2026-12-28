import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  etapaNaFracao,
  interpolarPoses,
  montarQuadros,
  POSE_BASE,
  poseNaPosicao,
  posesDiferentes,
  secaoNaPosicao,
} from '../../src/3d/cena/coreografia.js'
import { DESLOCAMENTO_CAMADAS, pontoNaCamadaAberta, progressoDaCamada } from '../../src/3d/cena/explosao.js'
import { DT_MAXIMO_S, fatorDeInercia, perseguir } from '../../src/3d/cena/inercia.js'
import { criarPosesFixas, criarRoteiro, ETAPAS, FORMATOS, formatoDaTela } from '../../src/3d/cena/roteiro.js'
import { criarDensidadeAdaptativa, densidadeIdeal } from '../../src/3d/cena/densidade-adaptativa.js'
import { criarMonitorDeQuadros, QUADROS_POR_SEGUNDO_MINIMOS } from '../../src/3d/cena/quadros-baixos.js'

/** Ordem das seções das amostras (a página real, com outras seções, é testada em roteiro-da-pagina.test.mjs). */
const ORDEM_DAS_AMOSTRAS = ['topo', 'escaneamento', 'camadas', 'para-quem', 'manifesto', 'chamada', 'rodape']
const pose = (campos) => ({ ...POSE_BASE, ...campos })

test('interpolar poses: extremos devolvem as poses de origem e destino', () => {
  const a = pose({ x: -1, abertura: 0 })
  const b = pose({ x: 1, abertura: 1 })
  assert.deepEqual(interpolarPoses(a, b, 0), a)
  assert.deepEqual(interpolarPoses(a, b, 1), b)
})

test('interpolar poses: o tamanho avança em escala logarítmica', () => {
  const meio = interpolarPoses(pose({ tamanho: 1 }), pose({ tamanho: 4 }), 0.5)
  assert.ok(Math.abs(meio.tamanho - 2) < 1e-12)
})

test('montar quadros: a fração vira posição na página pelo índice da seção', () => {
  const quadros = montarQuadros(['a', 'b'], { a: [[0.5, { x: 1 }]], b: [[0.25, { x: 2 }]] })
  assert.deepEqual(
    quadros.map((quadro) => [quadro.em, quadro.pose.x]),
    [
      [0.5, 1],
      [1.25, 2],
    ],
  )
})

test('montar quadros: falha nomeando a seção sem roteiro', () => {
  assert.throws(() => montarQuadros(['a', 'b'], { a: [[0, {}]] }), /Seções sem pose no roteiro: b/)
})

test('pose na posição: parada antes do primeiro e depois do último quadro', () => {
  const quadros = montarQuadros(['a'], { a: [[0.2, { x: -1 }], [0.8, { x: 1 }]] })
  assert.equal(poseNaPosicao(quadros, 0).x, -1)
  assert.equal(poseNaPosicao(quadros, 1).x, 1)
})

test('pose na posição: no meio entre dois quadros, a média (suavização simétrica)', () => {
  const quadros = montarQuadros(['a'], { a: [[0.2, { x: -1 }], [0.8, { x: 1 }]] })
  assert.ok(Math.abs(poseNaPosicao(quadros, 0.5).x) < 1e-12)
})

test('pose na posição: sem quadros, a pose base', () => {
  assert.deepEqual(poseNaPosicao([], 3), POSE_BASE)
})

test('seção na posição: limita ao intervalo das seções', () => {
  assert.equal(secaoNaPosicao(-0.2, 3), 0)
  assert.equal(secaoNaPosicao(1.99, 3), 1)
  assert.equal(secaoNaPosicao(3.5, 3), 2)
})

test('etapa na fração: intervalo fechado no início e aberto no fim', () => {
  const etapas = { a: [0, 0.5], b: [0.5, 1.01] }
  assert.equal(etapaNaFracao(etapas, 0), 'a')
  assert.equal(etapaNaFracao(etapas, 0.5), 'b')
  assert.equal(etapaNaFracao(etapas, 1), 'b')
  assert.equal(etapaNaFracao(etapas, 2), null)
})

test('cascata: fechada em 0, todas abertas em 1, cobertura sai antes da base', () => {
  for (const camada of Object.keys(DESLOCAMENTO_CAMADAS)) {
    assert.equal(progressoDaCamada(0, camada), 0)
    assert.equal(progressoDaCamada(1, camada), 1)
  }
  assert.ok(progressoDaCamada(0.3, 'cobertura') > progressoDaCamada(0.3, 'amortecimento'))
  assert.ok(progressoDaCamada(0.3, 'amortecimento') > progressoDaCamada(0.3, 'base'))
  assert.throws(() => progressoDaCamada(0.5, 'sola'), /Camada desconhecida/)
})

test('ponto na camada aberta soma o deslocamento multiplicado pelo espaço', () => {
  const [x, y, z] = pontoNaCamadaAberta('cobertura', [0, 0, 0], 2)
  assert.deepEqual([x, y, z], DESLOCAMENTO_CAMADAS.cobertura.map((valor) => valor * 2))
})

test('inércia: fator independe da taxa de quadros', () => {
  const k = 0.1
  const umQuadroA30 = fatorDeInercia(k, 1 / 30)
  const doisQuadrosA60 = 1 - (1 - fatorDeInercia(k, 1 / 60)) ** 2
  assert.ok(Math.abs(umQuadroA30 - doisQuadrosA60) < 1e-12)
  assert.ok(Math.abs(fatorDeInercia(k, 1 / 60) - k) < 1e-12)
})

test('inércia: salto longo é limitado e dt negativo não anda', () => {
  assert.equal(fatorDeInercia(0.1, 5), fatorDeInercia(0.1, DT_MAXIMO_S))
  assert.equal(fatorDeInercia(0.1, -1), 0)
  assert.equal(perseguir(0, 10, 0.25), 2.5)
})

test('roteiro: todas as seções da página têm pose nos dois formatos, em ordem crescente', () => {
  for (const formato of Object.values(FORMATOS)) {
    const quadros = montarQuadros(ORDEM_DAS_AMOSTRAS, criarRoteiro(formato))
    for (let i = 1; i < quadros.length; i++) assert.ok(quadros[i].em > quadros[i - 1].em, `${formato} quadro ${i}`)
    const fixas = Object.keys(criarPosesFixas(formato))
    for (const secao of ORDEM_DAS_AMOSTRAS) assert.ok(fixas.includes(secao), `${formato}: pose fixa de ${secao}`)
  }
})

test('roteiro: topo montado, escaneamento vira material, camadas abrem e remontam', () => {
  const quadros = montarQuadros(ORDEM_DAS_AMOSTRAS, criarRoteiro(FORMATOS.largo))
  assert.equal(poseNaPosicao(quadros, 0.5).abertura, 0)
  assert.equal(poseNaPosicao(quadros, 1.26).material, 0)
  assert.equal(poseNaPosicao(quadros, 1.8).material, 1)
  assert.equal(poseNaPosicao(quadros, 2.38).abertura, 1)
  assert.equal(poseNaPosicao(quadros, 2.9).abertura, 0)
  assert.equal(poseNaPosicao(quadros, 6.5).abertura, 0)
})

test('roteiro: etapas de texto cobrem a seção sem buracos', () => {
  for (const etapas of Object.values(ETAPAS)) {
    const faixas = Object.values(etapas)
    assert.equal(faixas[0][0], 0)
    for (let i = 1; i < faixas.length; i++) assert.equal(faixas[i][0], faixas[i - 1][1])
    assert.ok(faixas.at(-1)[1] > 1)
  }
})

test('formato da tela: estreito abaixo de 768 px', () => {
  assert.equal(formatoDaTela(390), FORMATOS.estreito)
  assert.equal(formatoDaTela(768), FORMATOS.medio)
  assert.equal(formatoDaTela(1199), FORMATOS.medio)
  assert.equal(formatoDaTela(1200), FORMATOS.largo)
})

test('densidade adaptativa: desce quando a taxa cai e para na mínima', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 2, minima: 1.2 })
  const quadrosLentos = (segundos) => {
    let ultima = null
    for (let t = 0; t < segundos; t += 1 / 40) ultima = densidade.registrarQuadro(1 / 40) ?? ultima
    return ultima
  }
  quadrosLentos(2.05)
  assert.equal(densidade.densidade(), 1.6)
  quadrosLentos(5)
  assert.equal(densidade.densidade(), 1.2)
})

test('densidade ideal: superamostra a tela comum, acompanha o zoom e respeita os tetos', () => {
  const ideal = (largura, altura, densidadeDaTela) => densidadeIdeal({ largura, altura, densidadeDaTela })
  assert.equal(ideal(1440, 900, 1), 2)
  assert.equal(ideal(1600, 1000, 0.9), 1.8, 'zoom de 90%')
  assert.equal(ideal(390, 844, 3), 2, 'celular')
  assert.equal(ideal(3840, 2160, 1), 1, 'monitor 4K sem escala: só a densidade da tela')
  assert.equal(ideal(2560, 1440, 1), 1.5)
})

test('densidade adaptativa: placa muito lenta desce de uma vez o que falta', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 2, minima: 0.6 })
  registrarAPorSegundo(densidade, 14.5, 2.05)
  assert.ok(Math.abs(densidade.densidade() - 1) < 0.05, `${densidade.densidade()}`)
})

test('densidade adaptativa: a 60 fps não muda', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 2, minima: 1 })
  for (let i = 0; i < 600; i++) assert.equal(densidade.registrarQuadro(1 / 60), null)
  assert.equal(densidade.densidade(), 2)
})

/** Registra quadros a uma taxa fixa durante um tempo; devolve a última densidade nova (ou null). */
function registrarAPorSegundo(densidade, quadrosPorSegundo, segundos) {
  let ultima = null
  for (let t = 0; t < segundos - 1e-9; t += 1 / quadrosPorSegundo) {
    ultima = densidade.registrarQuadro(1 / quadrosPorSegundo) ?? ultima
  }
  return ultima
}

test('densidade adaptativa: com folga por cinco janelas, volta a subir sem passar da inicial', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 1, minima: 0.5 })
  registrarAPorSegundo(densidade, 40, 2.05)
  assert.equal(densidade.densidade(), 0.8)
  registrarAPorSegundo(densidade, 60, 12)
  assert.equal(densidade.densidade(), 1, 'subiu de volta à inicial depois da quarentena')
  registrarAPorSegundo(densidade, 60, 10)
  assert.equal(densidade.densidade(), 1, 'nunca acima da inicial')
})

test('densidade adaptativa: a densidade que acabou de falhar fica em quarentena', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 1, minima: 0.5 })
  registrarAPorSegundo(densidade, 40, 2.05)
  registrarAPorSegundo(densidade, 60, 6)
  assert.equal(densidade.densidade(), 0.8, 'cinco janelas boas não bastam logo depois da falha')
})

test('densidade adaptativa: entre 50 e 58 fps não sobe nem desce', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 1, minima: 0.5 })
  registrarAPorSegundo(densidade, 40, 2.05)
  registrarAPorSegundo(densidade, 54, 20)
  assert.equal(densidade.densidade(), 0.8)
})

test('quadros baixos: média abaixo do mínimo na janela de 3 s depois do aquecimento', () => {
  const monitor = criarMonitorDeQuadros()
  assert.equal(registrarNoMonitor(monitor, 30, 3.4), null, 'janela ainda aberta')
  const resultado = registrarNoMonitor(monitor, 30, 0.2)
  assert.ok(resultado.abaixo)
  assert.ok(Math.abs(resultado.media - 30) < 0.5, `média ${resultado.media}`)
  assert.equal(registrarNoMonitor(monitor, 30, 5), null, 'decide uma vez só')
  assert.deepEqual(monitor.resultado(), resultado)
})

test('quadros baixos: a 60 fps não recua, e o mínimo é configurável', () => {
  const rapido = criarMonitorDeQuadros()
  assert.equal(registrarNoMonitor(rapido, 60, 4).abaixo, false)
  const exigente = criarMonitorDeQuadros({ minimo: 1000 })
  assert.equal(registrarNoMonitor(exigente, 60, 4).abaixo, true)
  assert.equal(QUADROS_POR_SEGUNDO_MINIMOS, 40)
})

test('quadros baixos: o aquecimento (compilação) não entra na média', () => {
  const monitor = criarMonitorDeQuadros()
  monitor.registrarQuadro(0.45)
  const resultado = registrarNoMonitor(monitor, 60, 3.2)
  assert.equal(resultado.abaixo, false, `média ${resultado.media}`)
})

test('poses diferentes: tolerância absoluta, e o tamanho conta em proporção', () => {
  const a = pose({ x: 0.5, tamanho: 6 })
  assert.equal(posesDiferentes(a, { ...a }, 1e-4), false)
  assert.equal(posesDiferentes(a, { ...a, x: 0.5002 }, 1e-4), true)
  assert.equal(posesDiferentes(a, { ...a, tamanho: 6.0003 }, 1e-4), false, '0,005% do tamanho')
  assert.equal(posesDiferentes(a, { ...a, tamanho: 6.01 }, 1e-4), true)
})

test('roteiro: close do logotipo entre a cobertura e a EVA, com etapa de texto própria', () => {
  const quadros = montarQuadros(ORDEM_DAS_AMOSTRAS, criarRoteiro(FORMATOS.largo))
  const camadas = ORDEM_DAS_AMOSTRAS.indexOf('camadas')
  const cobertura = poseNaPosicao(quadros, camadas + 0.335)
  const logotipo = poseNaPosicao(quadros, camadas + 0.455)
  const eva = poseNaPosicao(quadros, camadas + 0.578)
  assert.ok(logotipo.tamanho > cobertura.tamanho, 'mais perto que o close da cobertura')
  assert.ok(logotipo.focoX < cobertura.focoX, 'no calcanhar (−x)')
  assert.equal(logotipo.rotulos, 0, 'sem rótulo das camadas no close do logotipo')
  assert.equal(eva.rasante, 1, 'luz rasante no close da EVA')
  assert.equal(cobertura.rasante, 0)
  assert.equal(etapaNaFracao(ETAPAS.camadas, 0.455), 'logotipo')
  assert.equal(etapaNaFracao(ETAPAS.camadas, 0.335), 'cobertura')
  assert.equal(etapaNaFracao(ETAPAS.camadas, 0.578), 'amortecimento')
})

test('roteiro: luz de estúdio (sem rasante) fora da vista explodida', () => {
  const quadros = montarQuadros(ORDEM_DAS_AMOSTRAS, criarRoteiro(FORMATOS.estreito))
  for (const posicao of [0.5, 1.5, 3.5, 4.5, 5.5, 6.5]) assert.equal(poseNaPosicao(quadros, posicao).rasante, 0, `posição ${posicao}`)
})

function registrarNoMonitor(monitor, quadrosPorSegundo, segundos) {
  let resultado = null
  for (let t = 0; t < segundos - 1e-9; t += 1 / quadrosPorSegundo) {
    resultado = monitor.registrarQuadro(1 / quadrosPorSegundo) ?? resultado
  }
  return resultado
}
