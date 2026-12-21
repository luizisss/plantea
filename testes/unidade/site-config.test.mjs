import { test } from 'node:test'
import assert from 'node:assert/strict'
import site from '../../site.config.js'

test('o endereço do site termina em barra, para %SITE_URL% concatenar caminhos', () => {
  assert.match(site.siteUrl, /^https:\/\/.+\/$/)
})

test('a base começa e termina em barra', () => {
  assert.match(site.base, /^\/.*\/$/)
})

test('título e descrição são os aprovados no COPY, seção 15', () => {
  assert.equal(site.titulo, 'Plantea: palmilha sob medida impressa em 3D (projeto de portfólio)')
  assert.equal(
    site.descricao,
    'Plantea é uma palmilha sob medida fictícia: escaneamento do pé pelo celular, modelagem e impressão 3D. Projeto de portfólio com experiência 3D.',
  )
})
