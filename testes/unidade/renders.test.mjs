import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CENAS } from '../../render/poses.js'
import {
  arquivosEsperados,
  arquivosFaltantes,
  IMAGEM_DE_COMPARTILHAMENTO,
  LARGURA_ORIGINAL,
  LARGURAS_WEBP,
  nomeDoWebp,
  RENDERS,
} from '../../scripts/renders-lista.mjs'

test('nome do WebP: nome do render, largura e extensão', () => {
  assert.equal(nomeDoWebp('topo', 480), 'topo-480.webp')
})

test('arquivos esperados: um WebP por render e largura, mais a imagem de compartilhamento', () => {
  const esperados = arquivosEsperados()
  assert.equal(esperados.length, RENDERS.length * LARGURAS_WEBP.length + 1)
  assert.ok(esperados.includes('uso-corrida-1200.webp'))
  assert.ok(esperados.includes('og.jpg'))
  assert.equal(new Set(esperados).size, esperados.length)
})

test('arquivos faltantes: pasta completa não falta nada, pasta vazia falta tudo', () => {
  assert.deepEqual(arquivosFaltantes(arquivosEsperados()), [])
  assert.deepEqual(arquivosFaltantes([]), arquivosEsperados())
})

test('arquivos faltantes: aponta só o que sumiu, ignorando arquivos a mais', () => {
  const presentes = arquivosEsperados().filter((arquivo) => arquivo !== 'mapa-de-apoio-800.webp')
  assert.deepEqual(arquivosFaltantes([...presentes, '.gitkeep']), ['mapa-de-apoio-800.webp'])
})

test('lista de renders: nomes em kebab-case, sem repetição, com altura inteira positiva', () => {
  const nomes = RENDERS.map(({ nome }) => nome)
  assert.equal(new Set(nomes).size, nomes.length)
  for (const { nome, altura } of RENDERS) {
    assert.match(nome, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.ok(Number.isInteger(altura) && altura > 0, nome)
  }
})

test('larguras: crescentes, e a fotografia original é maior que a maior publicada', () => {
  assert.deepEqual([...LARGURAS_WEBP], [...LARGURAS_WEBP].sort((a, b) => a - b))
  assert.ok(LARGURA_ORIGINAL > LARGURAS_WEBP.at(-1))
})

test('imagem de compartilhamento: 1200×630 em JPEG', () => {
  assert.deepEqual(IMAGEM_DE_COMPARTILHAMENTO, { arquivo: 'og.jpg', largura: 1200, altura: 630 })
})

test('cenas: cada render da lista tem uma cena, e só ele', () => {
  assert.deepEqual(Object.keys(CENAS).sort(), RENDERS.map(({ nome }) => nome).sort())
})

test('cenas: os três usos diferem só pelo alvo de deformação', () => {
  assert.equal(CENAS['uso-dia-a-dia'].uso, undefined)
  assert.equal(CENAS['uso-corrida'].uso, 'uso_corrida')
  assert.equal(CENAS['uso-trabalho'].uso, 'uso_trabalho')
  assert.deepEqual(CENAS['uso-corrida'].pose, CENAS['uso-dia-a-dia'].pose)
  assert.deepEqual(CENAS['uso-trabalho'].pose, CENAS['uso-dia-a-dia'].pose)
})

test('cenas: o mapa de apoio é a vista de cima com as zonas acesas', () => {
  assert.equal(CENAS['mapa-de-apoio'].zonas, true)
  assert.equal(CENAS['vista-de-cima'].zonas, undefined)
  assert.deepEqual(CENAS['mapa-de-apoio'].pose, CENAS['vista-de-cima'].pose)
})

test('cenas: cada camada aparece sozinha e a vista aberta abre as três', () => {
  for (const camada of ['base', 'amortecimento', 'cobertura']) {
    assert.deepEqual(CENAS[`camada-${camada}`].camadas, [camada])
  }
  assert.equal(CENAS['explodida-montada'].pose.abertura, 0)
  assert.equal(CENAS['explodida-aberta'].pose.abertura, 1)
})

test('cenas: fotografia estática, sem cursor, flutuação nem sombra', () => {
  for (const [nome, { pose }] of Object.entries(CENAS)) {
    assert.equal(pose.cursor, 0, nome)
    assert.equal(pose.flutuar, 0, nome)
    assert.equal(pose.sombra, 0, nome)
  }
})
