// Formulário de demonstração (paginas/formulario-demonstracao): confere o build servido em /plantea/.
// Constrói o site e o serve com `vite preview` numa porta própria; Chrome do sistema via playwright-core.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { abrirNavegador, construirSeNecessario, portaDoNavegador } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PORTA_DO_BUILD = portaDoNavegador(4175)
const CAMINHO_DO_OBRIGADO = '/plantea/obrigado/'
const COMPUTADOR = { viewport: { width: 1440, height: 900 } }
const MENSAGENS_DOS_QUATRO_ERROS = [
  'Escreva seu nome.',
  'Escreva seu e-mail.',
  'Escolha o tamanho do calçado, do 34 ao 46.',
  'Escolha para que você vai usar a palmilha.',
]

let servidor
let chrome
let origem
let enderecoDaPagina

before(async () => {
  await construirSeNecessario()
  servidor = await preview({ root: RAIZ, logLevel: 'error', preview: { host: '127.0.0.1', port: PORTA_DO_BUILD, strictPort: true } })
  enderecoDaPagina = servidor.resolvedUrls.local[0]
  origem = new URL(enderecoDaPagina).origin
  chrome = await abrirNavegador({ semWebGL: true })
})

after(async () => {
  await chrome?.close()
  await new Promise((resolver) => servidor?.httpServer.close(resolver))
})

async function abrir(opcoes = COMPUTADOR) {
  const contexto = await chrome.newContext(opcoes)
  const pagina = await contexto.newPage()
  await pagina.goto(enderecoDaPagina)
  return { contexto, pagina }
}

async function preencherPedidoValido(pagina) {
  await pagina.locator('#pedido-nome').fill('Ana Souza')
  await pagina.locator('#pedido-email').fill('ana@exemplo.com')
  await pagina.locator('#pedido-tamanho').selectOption('38')
  await pagina.locator('#pedido-uso-corrida').check()
}

const textoDosErros = (pagina) => pagina.locator('.campo__erro:visible').allInnerTexts()

describe('formulário de demonstração (build servido em /plantea/)', () => {
  test('envio vazio mostra os quatro erros em texto, não navega e põe o foco no primeiro campo', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir()
    try {
      await pagina.locator('form#pedido button[type="submit"]').click()
      assert.deepEqual(await textoDosErros(pagina), MENSAGENS_DOS_QUATRO_ERROS)
      assert.equal(new URL(pagina.url()).pathname, '/plantea/')
      assert.equal(await pagina.evaluate(() => document.activeElement.id), 'pedido-nome')
      assert.equal(await pagina.locator('form#pedido').evaluate((form) => form.noValidate), true)
      assert.match(await pagina.locator('.pedido__resumo').innerText(), /Confira os campos marcados/)
      for (const campo of ['nome', 'email', 'tamanho', 'uso']) {
        const dono = pagina.locator(`#pedido-${campo}`)
        assert.equal(await dono.getAttribute('aria-invalid'), 'true')
        assert.equal(await dono.getAttribute('aria-describedby'), `pedido-${campo}-erro`)
      }
    } finally {
      await contexto.close()
    }
  })

  test('e-mail inválido mostra só o erro do e-mail', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir()
    try {
      await preencherPedidoValido(pagina)
      await pagina.locator('#pedido-email').fill('ana@exemplo')
      await pagina.locator('form#pedido button[type="submit"]').click()
      assert.deepEqual(await textoDosErros(pagina), ['Confira o e-mail. Ele precisa ter o formato nome@exemplo.com.'])
      assert.equal(await pagina.evaluate(() => document.activeElement.id), 'pedido-email')
      assert.equal(new URL(pagina.url()).pathname, '/plantea/')
    } finally {
      await contexto.close()
    }
  })

  test('corrigir o campo apaga o erro dele', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir()
    try {
      await pagina.locator('form#pedido button[type="submit"]').click()
      await pagina.locator('#pedido-nome').fill('Ana')
      assert.equal((await textoDosErros(pagina)).length, 3)
      assert.equal(await pagina.locator('#pedido-nome').getAttribute('aria-invalid'), null)
    } finally {
      await contexto.close()
    }
  })

  test('marcar um uso desmarca os outros', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir()
    try {
      for (const uso of ['dia-a-dia', 'corrida', 'trabalho']) {
        await pagina.locator(`#pedido-uso-${uso}`).check()
        const marcados = await pagina.$$eval('#pedido-uso input', (radios) => radios.filter((radio) => radio.checked).map((radio) => radio.value))
        assert.deepEqual(marcados, [uso])
      }
    } finally {
      await contexto.close()
    }
  })

  test('envio válido abre /plantea/obrigado/ sem ? na URL e sem requisição além do próprio site', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir()
    try {
      const pedidos = []
      pagina.on('request', (pedido) => pedidos.push({ url: pedido.url(), metodo: pedido.method(), corpo: pedido.postData() }))
      await preencherPedidoValido(pagina)
      await Promise.all([pagina.waitForURL(`**${CAMINHO_DO_OBRIGADO}`), pagina.locator('form#pedido button[type="submit"]').click()])
      await pagina.waitForLoadState('networkidle')
      assert.equal(pagina.url(), `${origem}${CAMINHO_DO_OBRIGADO}`)
      assert.ok(!pagina.url().includes('?'))
      assert.ok(pedidos.length > 0, 'a navegação foi observada')
      for (const { url, metodo, corpo } of pedidos) {
        assert.equal(new URL(url).origin, origem, `domínio externo: ${url}`)
        assert.equal(new URL(url).search, '', `parâmetro na requisição: ${url}`)
        assert.equal(metodo, 'GET', `método ${metodo}: ${url}`)
        assert.equal(corpo, null, `corpo na requisição: ${url}`)
      }
    } finally {
      await contexto.close()
    }
  })

  test('com JavaScript desligado, envio válido chega a /plantea/obrigado/ sem dado na URL', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir({ ...COMPUTADOR, javaScriptEnabled: false })
    try {
      const pedidos = []
      pagina.on('request', (pedido) => pedidos.push(pedido.url()))
      await preencherPedidoValido(pagina)
      await Promise.all([pagina.waitForURL(`**${CAMINHO_DO_OBRIGADO}**`), pagina.locator('form#pedido button[type="submit"]').click()])
      const chegada = new URL(pagina.url())
      assert.equal(chegada.pathname, CAMINHO_DO_OBRIGADO)
      assert.equal(chegada.search, '')
      assert.equal(chegada.hash, '')
      for (const url of pedidos) assert.equal(new URL(url).origin, origem, `domínio externo: ${url}`)
    } finally {
      await contexto.close()
    }
  })

  test('com JavaScript desligado, o navegador ainda barra campo obrigatório vazio', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir({ ...COMPUTADOR, javaScriptEnabled: false })
    try {
      await pagina.locator('form#pedido button[type="submit"]').click()
      assert.equal(new URL(pagina.url()).pathname, '/plantea/')
    } finally {
      await contexto.close()
    }
  })
})
