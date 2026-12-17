import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const tokens = readFileSync('src/estilos/tokens.css', 'utf8')
const logotipo = readFileSync('public/marca/plantea.svg', 'utf8')

test('tokens.css define as quatro cores da direção E', () => {
  for (const cor of ['#2a1650', '#f7f5fb', '#ff6a3d', '#1f4d3a']) {
    assert.ok(tokens.toLowerCase().includes(cor), `falta ${cor}`)
  }
})

test('as pilhas de fonte têm a fonte de recuo logo após a principal', () => {
  assert.match(tokens, /--fonte-display:\s*'Anton',\s*'Anton Recuo'/)
  assert.match(tokens, /--fonte-acento:\s*'Fraunces',\s*'Fraunces Recuo'/)
  assert.match(tokens, /--fonte-texto:\s*'DM Sans',\s*'DM Sans Recuo'/)
})

test('nenhum CSS de src/estilos referencia domínio externo', () => {
  for (const arquivo of readdirSync('src/estilos').filter((nome) => nome.endsWith('.css'))) {
    const css = readFileSync(`src/estilos/${arquivo}`, 'utf8')
    assert.doesNotMatch(css, /url\(\s*['"]?(https?:)?\/\//, arquivo)
  }
})

test('o logotipo tem título acessível "Plantea"', () => {
  assert.match(logotipo, /<title[^>]*>Plantea<\/title>/)
  assert.match(logotipo, /role="img"/)
})
