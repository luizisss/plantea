// Páginas de obrigado e 404 (paginas/pagina-obrigado-e-404): confere o build servido em /plantea/.
// O `vite preview` devolve o index.html em caminho inexistente; o GitHub Pages devolve o 404.html com status 404.
// Por isso o teste usa um servidor estático mínimo que imita o Pages sobre o dist/.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { abrirNavegador, construirSeNecessario, portaDoNavegador } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const DIST = join(RAIZ, 'dist')
const BASE = '/plantea/'
const PORTA_DO_SERVIDOR = portaDoNavegador(4180)
const LARGURAS = [1440, 390]
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
}

let servidor
let chrome

/** Arquivo do dist/ para um caminho sob /plantea/ (pasta vira index.html); `null` se não existe. */
async function lerDoDist(caminho) {
  const relativo = normalize(decodeURIComponent(caminho.slice(BASE.length)))
  if (relativo.startsWith('..')) return null
  const alvo = join(DIST, relativo.endsWith('\\') || relativo === '.' ? join(relativo, 'index.html') : relativo)
  try {
    return { corpo: await readFile(alvo), tipo: TIPOS[extname(alvo)] ?? 'application/octet-stream' }
  } catch {
    return null
  }
}

async function responderComoGitHubPages(pedido, resposta) {
  const { pathname } = new URL(pedido.url, 'http://localhost')
  const arquivo = pathname.startsWith(BASE) ? await lerDoDist(pathname) : null
  if (arquivo) {
    resposta.writeHead(200, { 'content-type': arquivo.tipo }).end(arquivo.corpo)
    return
  }
  const naoEncontrada = await readFile(join(DIST, '404.html'))
  resposta.writeHead(404, { 'content-type': TIPOS['.html'] }).end(naoEncontrada)
}

before(async () => {
  await construirSeNecessario()
  servidor = createServer((pedido, resposta) => void responderComoGitHubPages(pedido, resposta))
  await new Promise((resolver) => servidor.listen(PORTA_DO_SERVIDOR, '127.0.0.1', resolver))
  chrome = await abrirNavegador({ semWebGL: true })
})

after(async () => {
  await chrome?.close()
  await new Promise((resolver) => servidor?.close(resolver))
})

async function abrir(caminho, largura) {
  const contexto = await chrome.newContext({ viewport: { width: largura, height: 900 } })
  const pagina = await contexto.newPage()
  const problemas = []
  const urlDoDocumento = `http://127.0.0.1:${PORTA_DO_SERVIDOR}${caminho}`
  pagina.on('response', (resposta) => {
    const ehDocumento = resposta.request().resourceType() === 'document'
    if (resposta.status() >= 400 && !ehDocumento) problemas.push(`HTTP ${resposta.status()} ${resposta.url()}`)
  })
  pagina.on('requestfailed', (pedido) => problemas.push(`falhou ${pedido.url()}`))
  // O Chrome registra no console o status 404 do próprio documento; só ele é esperado.
  pagina.on('console', (mensagem) => {
    const ehODocumento = mensagem.location().url === urlDoDocumento
    if (mensagem.type() === 'error' && !ehODocumento) problemas.push(`console: ${mensagem.text()}`)
  })
  pagina.on('pageerror', (erro) => problemas.push(`erro: ${erro.message}`))
  const resposta = await pagina.goto(`http://127.0.0.1:${PORTA_DO_SERVIDOR}${caminho}`, { waitUntil: 'networkidle' })
  await pagina.evaluate(() => document.fonts.ready)
  return { contexto, pagina, problemas, status: resposta.status() }
}

const PAGINAS = [
  {
    nome: 'obrigado',
    caminho: `${BASE}obrigado/`,
    status: 200,
    titulo: 'Pedido de demonstração feito | Plantea (projeto de portfólio)',
    h1: /Pedido de demonstração feito\./,
    texto: /nenhum dado foi enviado nem guardado/,
    link: 'Voltar para a página',
  },
  {
    nome: '404',
    caminho: `${BASE}nao-existe`,
    status: 404,
    titulo: 'Página não encontrada | Plantea (projeto de portfólio)',
    h1: /Esta página não existe\./,
    texto: /O endereço pode ter mudado ou estar digitado errado\./,
    link: 'Voltar para o início',
  },
]

for (const pagina of PAGINAS) {
  describe(`página ${pagina.nome}`, () => {
    test('mostra título, h1, texto aprovado, aviso de fictício, link para /plantea/ e noindex', { timeout: 30_000 }, async () => {
      const aberta = await abrir(pagina.caminho, 1440)
      try {
        assert.equal(aberta.status, pagina.status)
        assert.equal(await aberta.pagina.title(), pagina.titulo)
        assert.match((await aberta.pagina.locator('h1').textContent()).replace(/\s+/g, ' '), pagina.h1)
        assert.match(await aberta.pagina.locator('main').innerText(), pagina.texto)
        assert.match(await aberta.pagina.locator('.aviso').innerText(), /fictícia/)
        assert.equal(await aberta.pagina.locator('meta[name="robots"]').getAttribute('content'), 'noindex')
        const botao = aberta.pagina.locator('main .botao')
        assert.match(await botao.innerText(), new RegExp(pagina.link))
        assert.equal(await botao.getAttribute('href'), BASE)
        assert.equal(await aberta.pagina.locator('header .logo').getAttribute('href'), BASE)
      } finally {
        await aberta.contexto.close()
      }
    })

    test('os estilos e as fontes carregam, sem 404 de arquivo nem erro no console', { timeout: 30_000 }, async () => {
      const aberta = await abrir(pagina.caminho, 1440)
      try {
        const h1 = await aberta.pagina.locator('h1').evaluate((elemento) => {
          const estilo = getComputedStyle(elemento)
          return { fonte: estilo.fontFamily, cor: estilo.color }
        })
        assert.match(h1.fonte, /Anton/)
        assert.equal(h1.cor, 'rgb(42, 22, 80)')
        assert.equal(await aberta.pagina.evaluate(() => document.fonts.check('1em Anton')), true)
        assert.deepEqual(aberta.problemas, [])
      } finally {
        await aberta.contexto.close()
      }
    })

    for (const largura of LARGURAS) {
      test(`${largura}px: sem rolagem horizontal`, { timeout: 30_000 }, async () => {
        const aberta = await abrir(pagina.caminho, largura)
        try {
          const { rolagem, janela } = await aberta.pagina.evaluate(() => ({
            rolagem: document.documentElement.scrollWidth,
            janela: window.innerWidth,
          }))
          assert.ok(rolagem <= janela, `scrollWidth ${rolagem} > ${janela}`)
        } finally {
          await aberta.contexto.close()
        }
      })
    }
  })
}

describe('404 em outros caminhos', () => {
  test('um caminho fundo também recebe a 404 com os estilos carregados', { timeout: 30_000 }, async () => {
    const aberta = await abrir(`${BASE}a/b/c/nao-existe`, 1440)
    try {
      assert.equal(aberta.status, 404)
      assert.match(await aberta.pagina.locator('h1').innerText(), /não\s+existe/i)
      assert.match(await aberta.pagina.locator('h1').evaluate((elemento) => getComputedStyle(elemento).fontFamily), /Anton/)
      assert.deepEqual(aberta.problemas, [])
    } finally {
      await aberta.contexto.close()
    }
  })
})
