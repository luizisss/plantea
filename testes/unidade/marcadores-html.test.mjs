import { test } from 'node:test'
import assert from 'node:assert/strict'
import site from '../../site.config.js'
import { marcadoresDoSite, substituirMarcadores } from '../../scripts/marcadores-html.mjs'

test('troca todas as ocorrências de cada marcador', () => {
  const html = '<a href="%BASE%">x</a><a href="%BASE%">y</a><p>%TITULO%</p>'
  const resultado = substituirMarcadores(html, { BASE: '/plantea/', TITULO: 'Plantea' })
  assert.equal(resultado, '<a href="/plantea/">x</a><a href="/plantea/">y</a><p>Plantea</p>')
})

test('falha com marcador desconhecido, citando o marcador', () => {
  assert.throws(
    () => substituirMarcadores('<p>%INEXISTENTE%</p>', { BASE: '/plantea/' }),
    /%INEXISTENTE%/,
  )
})

test('HTML sem marcador sai igual, inclusive porcentagens de CSS', () => {
  const html = '<div style="width:100%;height:50%"></div>'
  assert.equal(substituirMarcadores(html, {}), html)
})

test('HTML vazio sai vazio', () => {
  assert.equal(substituirMarcadores('', {}), '')
})

test('marcadoresDoSite cobre os cinco marcadores com os valores de site.config.js', () => {
  assert.deepEqual(marcadoresDoSite(site), {
    BASE: site.base,
    SITE_URL: site.siteUrl,
    PORTFOLIO_URL: site.portfolioUrl,
    TITULO: site.titulo,
    DESCRICAO: site.descricao,
  })
})

test('valor com $ é inserido literalmente', () => {
  assert.equal(substituirMarcadores('%TITULO%', { TITULO: 'R$ 10 $&' }), 'R$ 10 $&')
})
