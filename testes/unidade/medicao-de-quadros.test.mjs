// Parte pura do medidor de quadros (D-14): estatística e decisão de aprovação.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avaliarTrecho, LIMITES, mediana, percentil, resumirIntervalos } from '../../scripts/medicao-de-quadros.mjs'

const ligado = { tresDLigado: true, degrausLeves: [] }
const quadrosDe = (intervaloMs, quantidade) => Array(quantidade).fill(intervaloMs)

test('mediana de quantidade ímpar, par e vazia', () => {
  assert.equal(mediana([5, 1, 3]), 3)
  assert.equal(mediana([4, 1, 3, 2]), 2.5)
  assert.equal(mediana([]), 0)
})

test('percentil pelo posto mais próximo, sem alterar a lista recebida', () => {
  const intervalos = Array.from({ length: 100 }, (_, i) => 100 - i)
  assert.equal(percentil(intervalos, 0.95), 95)
  assert.equal(intervalos[0], 100)
  assert.equal(percentil([7], 0.95), 7)
  assert.equal(percentil([], 0.95), 0)
})

test('resumo converte o intervalo mediano em fps', () => {
  const resumo = resumirIntervalos(quadrosDe(16.67, 300))
  assert.equal(resumo.medianaFps, 60)
  assert.equal(resumo.p95Ms, 16.67)
  assert.equal(resumo.quadros, 300)
  assert.deepEqual(resumirIntervalos([]), { quadros: 0, medianaMs: 0, medianaFps: 0, p95Ms: 0 })
})

test('60 fps estáveis aprovam', () => {
  const decisao = avaliarTrecho(resumirIntervalos(quadrosDe(16.67, 300)), ligado)
  assert.deepEqual(decisao, { aprovado: true, motivos: [], avisos: [] })
})

test('mediana abaixo de 58 fps reprova, mesmo com p95 bom', () => {
  const decisao = avaliarTrecho(resumirIntervalos(quadrosDe(18, 300)), ligado)
  assert.equal(decisao.aprovado, false)
  assert.match(decisao.motivos[0], /mediana/)
})

test('p95 acima de 20 ms reprova, mesmo com mediana boa', () => {
  const intervalos = [...quadrosDe(16.67, 90), ...quadrosDe(33, 10)]
  const decisao = avaliarTrecho(resumirIntervalos(intervalos), ligado)
  assert.equal(decisao.aprovado, false)
  assert.equal(decisao.motivos.length, 1)
  assert.match(decisao.motivos[0], /p95/)
})

test('nos limites exatos, aprova', () => {
  const intervalos = [...quadrosDe(1000 / LIMITES.medianaFpsMinima, 96), ...quadrosDe(LIMITES.p95MsMaximo, 4)]
  assert.equal(avaliarTrecho(resumirIntervalos(intervalos), ligado).aprovado, true)
})

test('cair no modo sem 3D reprova, mesmo com bons números', () => {
  const decisao = avaliarTrecho(resumirIntervalos(quadrosDe(16.67, 300)), { tresDLigado: false, degrausLeves: [] })
  assert.equal(decisao.aprovado, false)
  assert.match(decisao.motivos[0], /sem 3D/)
})

test('nenhum quadro medido reprova', () => {
  assert.equal(avaliarTrecho(resumirIntervalos([]), ligado).aprovado, false)
})

test('modo leve aprova com aviso que nomeia os degraus', () => {
  const decisao = avaliarTrecho(resumirIntervalos(quadrosDe(16.67, 300)), { tresDLigado: true, degrausLeves: ['densidade-minima'] })
  assert.equal(decisao.aprovado, true)
  assert.match(decisao.avisos[0], /densidade-minima/)
})
