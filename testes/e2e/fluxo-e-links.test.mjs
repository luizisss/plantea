// Fluxo do visitante, varredura de links e avisos de portfólio (qualidade/testes-ponta-a-ponta): confere o build servido em /plantea/.
// Os testes de cada requisito isolado (botões, formulário, rolagem lateral, modo sem 3D) ficam nos outros arquivos desta pasta.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import site from '../../site.config.js'
import { abrirNavegador, construirSeNecessario, portaDoNavegador } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PORTA_DO_BUILD = portaDoNavegador(4181)
const CAMINHO_DO_OBRIGADO = '/plantea/obrigado/'
const TELAS = { computador: { viewport: { width: 1440, height: 900 } }, celular: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }
const PAGINAS_DO_SITE = ['', 'obrigado/', '404.html']
const REFERENCIAS_DO_DOM = 'a[href], link[href], script[src], img[src], source[src], source[srcset], img[srcset]'
const URL_EM_CSS = /url\(\s*(['"]?)(?!data:)([^'")]+)\1\s*\)/g

let servidor
let navegador
let origem

before(async () => {
  await construirSeNecessario()
  servidor = await preview({ root: RAIZ, logLevel: 'error', preview: { host: '127.0.0.1', port: PORTA_DO_BUILD, strictPort: true } })
  origem = new URL(servidor.resolvedUrls.local[0]).origin
  navegador = await abrirNavegador({ semWebGL: true })
})

after(async () => {
  await navegador?.close()
  await new Promise((resolver) => servidor?.httpServer.close(resolver))
})

const enderecoDe = (caminho = '') => `${origem}/plantea/${caminho}`

async function abrir(opcoes, caminho = '') {
  const contexto = await navegador.newContext(opcoes)
  const pagina = await contexto.newPage()
  await pagina.goto(enderecoDe(caminho), { waitUntil: 'networkidle' })
  return { contexto, pagina }
}

/** Todo endereço que a página referencia, já resolvido contra o endereço dela (srcset vira uma entrada por imagem). */
function referenciasDaPagina(pagina) {
  return pagina.evaluate((seletor) => {
    const enderecos = new Set()
    for (const elemento of document.querySelectorAll(seletor)) {
      for (const atributo of ['href', 'src']) if (elemento.hasAttribute(atributo)) enderecos.add(new URL(elemento.getAttribute(atributo), location.href).href)
      for (const candidata of (elemento.getAttribute('srcset') ?? '').split(',')) {
        if (candidata.trim()) enderecos.add(new URL(candidata.trim().split(/\s+/)[0], location.href).href)
      }
    }
    return [...enderecos]
  }, REFERENCIAS_DO_DOM)
}

describe('fluxo do visitante, do topo ao obrigado', () => {
  for (const [tela, opcoes] of Object.entries(TELAS)) {
    test(`${tela}: "Quero a minha" leva ao formulário, o envio válido abre o obrigado e o link volta à página`, { timeout: 90_000 }, async () => {
      const { contexto, pagina } = await abrir(opcoes)
      try {
        await pagina.locator('.topo__acao .botao').click()
        await pagina.waitForURL(/#pedido$/)
        assert.equal(await pagina.locator('#pedido-nome').isVisible(), true, 'o formulário está à vista')

        await pagina.locator('#pedido-nome').fill('Ana Souza')
        await pagina.locator('#pedido-email').fill('ana@exemplo.com')
        await pagina.locator('#pedido-tamanho').selectOption('38')
        await pagina.locator('#pedido-uso-corrida').check()
        await pagina.locator('form#pedido button[type="submit"]').click()
        await pagina.waitForURL(`${origem}${CAMINHO_DO_OBRIGADO}`)
        assert.equal(new URL(pagina.url()).search, '', 'nenhum dado do pedido na URL')
        assert.match(await pagina.locator('h1').textContent(), /Pedido de demonstração feito\./)

        await pagina.getByRole('link', { name: 'Voltar para a página' }).click()
        await pagina.waitForURL(enderecoDe())
        assert.equal(await pagina.locator('h1').isVisible(), true)
      } finally {
        await contexto.close()
      }
    })
  }
})

describe('varredura de links e arquivos (build servido em /plantea/)', () => {
  for (const caminho of PAGINAS_DO_SITE) {
    test(`/plantea/${caminho}: todo link, imagem, script, folha de estilo e fonte do mesmo site responde sem 404`, { timeout: 90_000 }, async () => {
      const { contexto, pagina } = await abrir(TELAS.computador, caminho)
      try {
        const referencias = await referenciasDaPagina(pagina)
        const folhas = referencias.filter((url) => new URL(url).pathname.endsWith('.css'))
        for (const folha of folhas) {
          const css = await (await contexto.request.get(folha)).text()
          for (const [, , relativo] of css.matchAll(URL_EM_CSS)) referencias.push(new URL(relativo, folha).href)
        }
        const doSite = referencias.filter((url) => new URL(url).origin === origem)
        assert.ok(doSite.length > 3, 'a varredura achou os arquivos da página')

        const falhas = []
        for (const url of new Set(doSite)) {
          const { pathname, hash } = new URL(url)
          if (!pathname.startsWith('/plantea/')) falhas.push(`fora do caminho base: ${url}`)
          const resposta = await contexto.request.get(url)
          if (resposta.status() !== 200) falhas.push(`HTTP ${resposta.status()} ${url}`)
          if (hash && pathname === new URL(pagina.url()).pathname && (await pagina.locator(`[id="${hash.slice(1)}"]`).count()) !== 1) {
            falhas.push(`âncora sem destino: ${url}`)
          }
        }
        assert.deepEqual(falhas, [])
      } finally {
        await contexto.close()
      }
    })
  }

  test('os únicos endereços de fora do site em qualquer das três páginas são o portfólio e o endereço canônico, ambos em https', { timeout: 90_000 }, async () => {
    for (const caminho of PAGINAS_DO_SITE) {
      const { contexto, pagina } = await abrir(TELAS.computador, caminho)
      try {
        const externos = (await referenciasDaPagina(pagina)).filter((url) => new URL(url).origin !== origem)
        const foraDoPortfolio = externos.filter((url) => ![site.portfolioUrl, site.siteUrl].some((permitido) => url.startsWith(permitido)))
        assert.deepEqual(foraDoPortfolio, [], `/plantea/${caminho}`)
      } finally {
        await contexto.close()
      }
    }
  })
})

describe('portfólio', () => {
  test('o href do link do portfólio é o de site.config.js em todas as páginas', { timeout: 90_000 }, async () => {
    for (const caminho of PAGINAS_DO_SITE) {
      const { contexto, pagina } = await abrir(TELAS.computador, caminho)
      try {
        const links = await pagina.locator('a', { hasText: 'Ver o portfólio' }).evaluateAll((elementos) => elementos.map((link) => link.getAttribute('href')))
        assert.ok(links.length >= 1, `/plantea/${caminho} tem o link`)
        for (const href of links) assert.equal(href, site.portfolioUrl)
      } finally {
        await contexto.close()
      }
    }
  })

  test('o aviso de portfólio aparece no topo, junto ao formulário e no rodapé da página principal', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir(TELAS.computador)
    try {
      const avisos = {
        topo: pagina.locator('.aviso'),
        formulario: pagina.locator('form#pedido .pedido__aviso'),
        rodape: pagina.locator('footer', { hasText: 'Projeto de portfólio, marca e produto fictícios' }),
      }
      for (const [lugar, aviso] of Object.entries(avisos)) {
        assert.equal(await aviso.count(), 1, `aviso em ${lugar}`)
        assert.match(await aviso.innerText(), /portfólio/i, `aviso em ${lugar} fala de portfólio`)
      }
      // a tela de carregamento é temporária e cobre a página; o primeiro bloco de conteúdo continua sendo o aviso
      assert.equal(await pagina.evaluate(() => document.querySelector('body > :not(.carregamento)').className), 'aviso', 'o aviso é o primeiro bloco da página')
    } finally {
      await contexto.close()
    }
  })
})
