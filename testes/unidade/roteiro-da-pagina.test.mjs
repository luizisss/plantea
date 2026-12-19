// Roteiro da página principal real (modelo-3d/visualizador-3d): poses das seções novas, escolhas do visitante,
// zonas do mapa de apoio e gesto de giro. Tudo puro ou com um elemento de mentira: sem navegador.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { etapaNaFracao, montarQuadros, POSE_BASE, poseNaPosicao } from '../../src/3d/cena/coreografia.js'
import { camposDasEscolhas, USOS, ZONAS_DO_MAPA } from '../../src/3d/cena/escolhas.js'
import { FORMATOS, ETAPAS, ROTEIRO_DA_PAGINA, ROTEIRO_DAS_AMOSTRAS } from '../../src/3d/cena/roteiro.js'
import { ZONAS } from '../../src/3d/cena/zonas.js'
import { ligarGestoDeGiro } from '../../src/js/gesto-de-giro.js'

/** Seções com `data-cena` do index.html, na ordem em que aparecem. */
const ORDEM_DA_PAGINA = [
  'topo',
  'escaneamento',
  'personalizacao',
  'camadas',
  'mapa-de-apoio',
  'para-quem',
  'especificacoes',
  'perguntas',
  'chamada',
  'rodape',
]
const FORMATOS_DA_TELA = Object.values(FORMATOS)
const posicaoNaSecao = (secao, fracao) => ORDEM_DA_PAGINA.indexOf(secao) + fracao

test('roteiro da página: toda seção tem pose nos dois formatos, em ordem crescente, e pose fixa', () => {
  for (const formato of FORMATOS_DA_TELA) {
    const quadros = montarQuadros(ORDEM_DA_PAGINA, ROTEIRO_DA_PAGINA.criar(formato))
    for (let i = 1; i < quadros.length; i++) assert.ok(quadros[i].em > quadros[i - 1].em, `${formato} quadro ${i}`)
    const fixas = Object.keys(ROTEIRO_DA_PAGINA.posesFixas(formato))
    for (const secao of ORDEM_DA_PAGINA) assert.ok(fixas.includes(secao), `${formato}: pose fixa de ${secao}`)
  }
})

test('roteiro da página: a página só difere das amostras no topo do celular', () => {
  const largo = (roteiros) => roteiros.criar(FORMATOS.largo)
  assert.deepEqual(largo(ROTEIRO_DA_PAGINA), largo(ROTEIRO_DAS_AMOSTRAS))
  const estreitoDaPagina = ROTEIRO_DA_PAGINA.criar(FORMATOS.estreito)
  const estreitoDasAmostras = ROTEIRO_DAS_AMOSTRAS.criar(FORMATOS.estreito)
  assert.deepEqual({ ...estreitoDaPagina, topo: null }, { ...estreitoDasAmostras, topo: null })
  assert.ok(estreitoDaPagina.topo[0][1].y < estreitoDasAmostras.topo[0][1].y, 'a palmilha desce para onde fica a imagem, abaixo do texto')
})

test('roteiro da página: a forma de uso só vale na personalização, e o mapa de apoio só acende ali', () => {
  for (const formato of FORMATOS_DA_TELA) {
    const quadros = montarQuadros(ORDEM_DA_PAGINA, ROTEIRO_DA_PAGINA.criar(formato))
    const em = (secao, fracao) => poseNaPosicao(quadros, posicaoNaSecao(secao, fracao))
    assert.equal(em('personalizacao', 0.5).personalizada, 1, formato)
    assert.equal(em('mapa-de-apoio', 0.5).zonas, 1, formato)
    for (const secao of ORDEM_DA_PAGINA.filter((nome) => nome !== 'personalizacao')) {
      assert.equal(em(secao, 0.5).personalizada, 0, `${formato}: ${secao} sem deformação`)
    }
    for (const secao of ORDEM_DA_PAGINA.filter((nome) => nome !== 'mapa-de-apoio')) {
      assert.equal(em(secao, 0.5).zonas, 0, `${formato}: ${secao} sem zona acesa`)
    }
  }
})

test('roteiro da página: personalização de lado, mapa de cima, camadas montadas fora da vista explodida', () => {
  const quadros = montarQuadros(ORDEM_DA_PAGINA, ROTEIRO_DA_PAGINA.criar(FORMATOS.largo))
  const deLado = poseNaPosicao(quadros, posicaoNaSecao('personalizacao', 0.5))
  const deCima = poseNaPosicao(quadros, posicaoNaSecao('mapa-de-apoio', 0.5))
  assert.ok(deLado.rotX < 0.6, 'de lado (quase de perfil)')
  assert.ok(Math.abs(deCima.rotX - Math.PI / 2) < 1e-9, 'de cima, de frente para a câmera')
  assert.equal(deCima.abertura, 0)
  assert.equal(deLado.abertura, 0)
})

test('roteiro da página: as perguntas tiram a palmilha de cena e a chamada final a traz de volta', () => {
  for (const formato of FORMATOS_DA_TELA) {
    const quadros = montarQuadros(ORDEM_DA_PAGINA, ROTEIRO_DA_PAGINA.criar(formato))
    const em = (secao, fracao) => poseNaPosicao(quadros, posicaoNaSecao(secao, fracao))
    assert.ok(em('especificacoes', 0.5).presenca === 1, `${formato}: palmilha nas especificações`)
    for (const fracao of [0.1, 0.5, 0.85]) assert.equal(em('perguntas', fracao).presenca, 0, `${formato}: fora de cena em ${fracao}`)
    assert.equal(em('chamada', 0.5).presenca, 1, `${formato}: de volta na chamada`)
    assert.equal(em('perguntas', 0.5).flutuar, 0, 'fora de cena não flutua')
  }
})

test('roteiro da página: só o topo tem gesto de giro', () => {
  const quadros = montarQuadros(ORDEM_DA_PAGINA, ROTEIRO_DA_PAGINA.criar(FORMATOS.largo))
  assert.equal(poseNaPosicao(quadros, 0.5).gesto, 1)
  assert.equal(poseNaPosicao(quadros, posicaoNaSecao('camadas', 0.5)).gesto, 0)
  assert.equal(poseNaPosicao(quadros, posicaoNaSecao('rodape', 0.5)).gesto, 0)
})

test('movimento reduzido: personalização, mapa de apoio e perguntas ficam sem palmilha, com os renders; o topo gira', () => {
  for (const formato of FORMATOS_DA_TELA) {
    const fixas = ROTEIRO_DA_PAGINA.posesFixas(formato)
    for (const secao of ['personalizacao', 'mapa-de-apoio', 'perguntas']) assert.equal(fixas[secao].presenca, 0, `${formato}: ${secao}`)
    for (const secao of ['topo', 'escaneamento', 'camadas', 'para-quem', 'especificacoes', 'chamada', 'rodape']) {
      assert.equal({ ...POSE_BASE, ...fixas[secao] }.presenca, 1, `${formato}: ${secao}`)
    }
    assert.equal(fixas.topo.gesto, 1, 'o visitante ainda gira a palmilha do topo (ação dele, não animação)')
    assert.equal(fixas.topo.cursor, 0)
    assert.equal(fixas.camadas.abertura, 1)
    assert.equal(fixas.camadas.rotulos, 1)
  }
})

test('etapas: o terceiro passo é "chega" e o mapa de apoio tem uma etapa por zona, na ordem do texto', () => {
  assert.deepEqual(Object.keys(ETAPAS.escaneamento), ['escaneie', 'modela', 'chega'])
  assert.deepEqual(Object.keys(ETAPAS['mapa-de-apoio']), ['arco', 'calcanhar', 'antepe'])
  assert.equal(etapaNaFracao(ETAPAS['mapa-de-apoio'], 0.3), 'arco')
  assert.equal(etapaNaFracao(ETAPAS['mapa-de-apoio'], 0.5), 'calcanhar')
  assert.equal(etapaNaFracao(ETAPAS['mapa-de-apoio'], 0.75), 'antepe')
  assert.equal(etapaNaFracao(ETAPAS.escaneamento, 0.9), 'chega')
})

test('escolhas: o dia a dia é a forma base; corrida e trabalho acendem só o próprio alvo, pelo peso da pose', () => {
  const pesos = { personalizada: 1, zonas: 0 }
  assert.deepEqual(camposDasEscolhas(pesos, { uso: USOS.diaADia, zona: null }), {
    usoCorrida: 0, usoTrabalho: 0, zonaArco: 0, zonaCalcanhar: 0, zonaAntepe: 0,
  })
  assert.equal(camposDasEscolhas(pesos, { uso: USOS.corrida, zona: null }).usoCorrida, 1)
  assert.equal(camposDasEscolhas(pesos, { uso: USOS.corrida, zona: null }).usoTrabalho, 0)
  assert.equal(camposDasEscolhas(pesos, { uso: USOS.trabalho, zona: null }).usoTrabalho, 1)
  assert.equal(camposDasEscolhas({ personalizada: 0.4, zonas: 0 }, { uso: USOS.trabalho, zona: null }).usoTrabalho, 0.4, 'fora da seção o peso some')
  assert.equal(camposDasEscolhas({ personalizada: 0, zonas: 0 }, { uso: USOS.corrida, zona: null }).usoCorrida, 0)
})

test('escolhas: uma zona por vez, pelo peso da pose, e nenhuma quando não há zona ativa', () => {
  const acesas = (zona, zonas = 1) => {
    const campos = camposDasEscolhas({ personalizada: 0, zonas }, { uso: USOS.diaADia, zona })
    return [campos.zonaArco, campos.zonaCalcanhar, campos.zonaAntepe]
  }
  assert.deepEqual(acesas(ZONAS_DO_MAPA.arco), [1, 0, 0])
  assert.deepEqual(acesas(ZONAS_DO_MAPA.calcanhar), [0, 1, 0])
  assert.deepEqual(acesas(ZONAS_DO_MAPA.antepe), [0, 0, 1])
  assert.deepEqual(acesas(null), [0, 0, 0])
  assert.deepEqual(acesas(ZONAS_DO_MAPA.arco, 0), [0, 0, 0], 'fora do mapa de apoio nada acende')
})

test('zonas do mapa de apoio: três faixas do comprimento, na ordem calcanhar, arco, antepé, sem se sobrepor', () => {
  assert.deepEqual(Object.keys(ZONAS).sort(), ['antepe', 'arco', 'calcanhar'])
  const faixas = [ZONAS.calcanhar, ZONAS.arco, ZONAS.antepe]
  for (const { de, ate } of faixas) assert.ok(de >= 0 && ate <= 1 && de < ate)
  for (let i = 1; i < faixas.length; i++) assert.ok(faixas[i].de > faixas[i - 1].ate, 'faixas separadas')
})

/** Elemento de mentira: guarda os ouvintes e deixa o teste disparar eventos de ponteiro. */
function superficieDeMentira() {
  const ouvintes = new Map()
  return {
    capturados: [],
    addEventListener: (tipo, funcao) => ouvintes.set(tipo, funcao),
    removeEventListener: (tipo) => ouvintes.delete(tipo),
    setPointerCapture(id) {
      this.capturados.push(id)
    },
    disparar: (tipo, evento) => ouvintes.get(tipo)?.(evento),
    ouvintesAtivos: () => ouvintes.size,
  }
}
const ponteiro = (campos) => ({ pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0, ...campos })

test('gesto de giro: no toque só a horizontal gira, e o dedo que vira rolagem (pointercancel) para o giro', () => {
  const superficie = superficieDeMentira()
  const giros = []
  ligarGestoDeGiro(superficie, (giro) => giros.push(giro))
  superficie.disparar('pointerdown', ponteiro({ clientX: 100, clientY: 100 }))
  superficie.disparar('pointermove', ponteiro({ clientX: 150, clientY: 160 }))
  assert.equal(giros.length, 1)
  assert.ok(giros[0].giroY > 0, 'arrastar para a direita gira')
  assert.equal(giros[0].giroX, 0, 'o toque não inclina')
  assert.deepEqual(superficie.capturados, [], 'o toque não captura o ponteiro (o navegador cuida da rolagem)')
  superficie.disparar('pointercancel', ponteiro({}))
  superficie.disparar('pointermove', ponteiro({ clientX: 300, clientY: 300 }))
  assert.equal(giros.length, 1)
})

test('gesto de giro: o mouse gira e inclina, só com o botão principal, e ignora ponteiro de outro dedo', () => {
  const superficie = superficieDeMentira()
  const giros = []
  const gesto = ligarGestoDeGiro(superficie, (giro) => giros.push(giro))
  superficie.disparar('pointerdown', ponteiro({ pointerType: 'mouse', button: 2 }))
  superficie.disparar('pointermove', ponteiro({ pointerType: 'mouse', clientX: 50 }))
  assert.equal(giros.length, 0, 'o botão direito não gira')
  superficie.disparar('pointerdown', ponteiro({ pointerType: 'mouse', clientX: 10, clientY: 10 }))
  superficie.disparar('pointermove', ponteiro({ pointerType: 'mouse', pointerId: 2, clientX: 99 }))
  assert.equal(giros.length, 0, 'outro ponteiro é ignorado')
  superficie.disparar('pointermove', ponteiro({ pointerType: 'mouse', clientX: 30, clientY: 40 }))
  assert.ok(giros[0].giroY > 0 && giros[0].giroX > 0)
  assert.deepEqual(superficie.capturados, [1])
  gesto.destruir()
  assert.equal(superficie.ouvintesAtivos(), 0)
})
