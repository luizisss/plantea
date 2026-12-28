// Página principal montada (paginas/pagina-principal), sem a experiência 3D: confere o build servido em /plantea/.
// Constrói o site e o serve com `vite preview` numa porta própria; Chrome do sistema via playwright-core.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import site from '../../site.config.js'
import { abrirNavegador, construirSeNecessario, portaDoNavegador } from './ambiente.mjs'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const PORTA_DO_BUILD = portaDoNavegador(4174)
const LARGURAS_SEM_ROLAGEM_LATERAL = [1440, 1024, 768, 390]
const CELULAR = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const USOS = ['dia-a-dia', 'corrida', 'trabalho']
const EXPRESSOES_PROIBIDAS = /cur(a|ar)|tratar|eliminar a dor|aprovado por médicos|garantia de resultado|antes e depois|últimas unidades|depoimento/i

let servidor
let chrome
let enderecoDaPagina

before(async () => {
  await construirSeNecessario()
  servidor = await preview({ root: RAIZ, logLevel: 'error', preview: { host: '127.0.0.1', port: PORTA_DO_BUILD, strictPort: true } })
  enderecoDaPagina = `${servidor.resolvedUrls.local[0]}`
  chrome = await abrirNavegador({ semWebGL: true })
})

after(async () => {
  await chrome?.close()
  await new Promise((resolver) => servidor?.httpServer.close(resolver))
})

function lerIndexConstruido() {
  return readFile(new URL('dist/index.html', `file://${RAIZ.replaceAll('\\', '/')}`), 'utf8')
}

async function abrir(contextoOpcoes) {
  const contexto = await chrome.newContext(contextoOpcoes)
  const pagina = await contexto.newPage()
  const problemas = []
  pagina.on('response', (resposta) => {
    if (resposta.status() >= 400) problemas.push(`HTTP ${resposta.status()} ${resposta.url()}`)
  })
  pagina.on('requestfailed', (pedido) => problemas.push(`falhou ${pedido.url()}`))
  pagina.on('console', (mensagem) => {
    if (mensagem.type() === 'error') problemas.push(`console: ${mensagem.text()}`)
  })
  pagina.on('pageerror', (erro) => problemas.push(`erro: ${erro.message}`))
  await pagina.goto(enderecoDaPagina)
  return { contexto, pagina, problemas }
}

/** Rola a página inteira aos poucos para o navegador pedir as imagens preguiçosas. */
async function percorrerAPagina(pagina) {
  await pagina.evaluate(async () => {
    const passo = window.innerHeight * 0.8
    for (let y = 0; y < document.documentElement.scrollHeight; y += passo) {
      window.scrollTo(0, y)
      await new Promise((resolver) => setTimeout(resolver, 60))
    }
    window.scrollTo(0, 0)
  })
  await pagina.waitForLoadState('networkidle')
}

describe('página principal (build servido em /plantea/)', () => {
  test('o HTML final não tem marcador %…% nem expressão proibida do nicho de saúde', async () => {
    const html = await lerIndexConstruido()
    assert.doesNotMatch(html, /%[A-Z_]+%/)
    assert.doesNotMatch(html, EXPRESSOES_PROIBIDAS)
  })

  test('o HTML final tem título, descrição, Open Graph com imagem absoluta e JSON-LD de Organization', async () => {
    const html = await lerIndexConstruido()
    const meta = (atributo, nome) => html.match(new RegExp(`<meta ${atributo}="${nome}" content="([^"]*)"`))?.[1]
    assert.match(html, /<html lang="pt-BR">/)
    assert.ok(html.includes(`<title>${site.titulo}</title>`))
    assert.equal(meta('name', 'description'), site.descricao)
    assert.equal(meta('property', 'og:title'), site.titulo)
    assert.equal(meta('property', 'og:description'), site.descricao)
    assert.equal(meta('property', 'og:image'), `${site.siteUrl}renders/og.jpg`)
    assert.ok(meta('property', 'og:image').startsWith('https://luizisss.github.io/plantea/'))
    assert.equal(meta('property', 'og:image:width'), '1200')
    assert.equal(meta('property', 'og:image:height'), '630')
    assert.equal(meta('property', 'og:image:alt'), 'Palmilha Plantea em 3D com as três camadas separadas.')
    assert.equal(meta('property', 'og:type'), 'website')
    assert.equal(meta('property', 'og:url'), site.siteUrl)
    assert.equal(meta('property', 'og:locale'), 'pt_BR')
    assert.equal(meta('name', 'twitter:card'), 'summary_large_image')
    assert.doesNotMatch(html, /"Product"|"Offer"|"FAQPage"/)
  })

  test('o JSON-LD é válido, é uma Organization e aponta para o logotipo e o site', async () => {
    const html = await lerIndexConstruido()
    const bruto = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]
    assert.ok(bruto, 'bloco JSON-LD presente')
    const dados = JSON.parse(bruto)
    assert.equal(dados['@type'], 'Organization')
    assert.equal(dados.name, 'Plantea')
    assert.equal(dados.url, site.siteUrl)
    assert.equal(dados.logo, `${site.siteUrl}marca/plantea.svg`)
    assert.equal(dados.description, 'Marca fictícia criada para um projeto de portfólio. Nada é vendido.')
  })

  test('390×844: h1, botão "Quero a minha" e aviso de portfólio aparecem sem rolar', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir(CELULAR)
    try {
      const altura = 844
      for (const seletor of ['.aviso', 'h1', '.topo__acao .botao', '.topo__acao .nota']) {
        const caixa = await pagina.locator(seletor).boundingBox()
        assert.ok(caixa, `${seletor} visível`)
        assert.ok(caixa.y >= 0 && caixa.y + caixa.height <= altura, `${seletor} dentro da primeira tela (y=${caixa.y}, altura=${caixa.height})`)
      }
      assert.match(await pagina.locator('.topo__acao .nota').innerText(), /fictício/)
    } finally {
      await contexto.close()
    }
  })

  test('todo "Quero a minha" aponta para #pedido e nenhum outro botão de ação leva a outro lugar', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir({ viewport: { width: 1440, height: 900 } })
    try {
      const textosELinks = await pagina.$$eval('a', (links) => links.map((link) => ({ texto: link.textContent.trim(), href: link.getAttribute('href') })))
      const quero = textosELinks.filter(({ texto }) => texto.startsWith('Quero a minha'))
      assert.ok(quero.length >= 2, 'cabeçalho e topo têm o botão')
      for (const link of quero) assert.equal(link.href, '#pedido')
      const botoesFora = await pagina.$$eval('a.botao', (links) => links.map((link) => link.getAttribute('href')).filter((href) => href !== '#pedido'))
      assert.deepEqual(botoesFora, [])
      assert.equal(await pagina.locator('#pedido').count(), 1)
    } finally {
      await contexto.close()
    }
  })

  test('formulário: ids e rótulos do contrato, nenhum campo com name, ação para obrigado/ por GET', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir({ viewport: { width: 1440, height: 900 } })
    try {
      const formulario = await pagina.locator('form#pedido').evaluate((form) => ({
        action: form.getAttribute('action'),
        method: form.getAttribute('method'),
        camposComName: [...form.querySelectorAll('input, select, textarea, button')].filter((campo) => campo.hasAttribute('name')).length,
      }))
      assert.equal(formulario.action, '/plantea/obrigado/')
      assert.equal(formulario.method, 'get')
      assert.equal(formulario.camposComName, 0)
      const rotulos = { 'pedido-nome': 'Nome', 'pedido-email': 'E-mail', 'pedido-tamanho': 'Tamanho do calçado' }
      for (const [id, rotulo] of Object.entries(rotulos)) {
        assert.equal((await pagina.locator(`label[for="${id}"]`).innerText()).trim(), rotulo)
      }
      assert.equal(await pagina.locator('#pedido-uso legend').innerText(), 'Para que você vai usar?')
      for (const uso of USOS) assert.equal(await pagina.locator(`#pedido-uso-${uso}`).count(), 1)
      assert.equal(await pagina.locator('#pedido-tamanho option').count(), 14)
      const avisoAntesDoBotao = await pagina.locator('form#pedido').evaluate((form) => {
        const aviso = form.querySelector('.pedido__aviso')
        const botao = form.querySelector('button[type="submit"]')
        return Boolean(aviso.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING)
      })
      assert.ok(avisoAntesDoBotao, 'o aviso vem antes do botão de envio')
    } finally {
      await contexto.close()
    }
  })

  test('perguntas frequentes: cada <details> abre e fecha pelo teclado', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir({ viewport: { width: 1440, height: 900 } })
    try {
      const resumo = pagina.locator('.pergunta summary').first()
      const pergunta = pagina.locator('.pergunta').first()
      await resumo.focus()
      assert.equal(await pergunta.evaluate((elemento) => elemento.open), false)
      await pagina.keyboard.press('Enter')
      assert.equal(await pergunta.evaluate((elemento) => elemento.open), true)
      await pagina.keyboard.press('Space')
      assert.equal(await pergunta.evaluate((elemento) => elemento.open), false)
      assert.equal(await pagina.locator('.pergunta').count(), 8)
    } finally {
      await contexto.close()
    }
  })

  test('personalização: cada botão de uso marca aria-pressed e troca o render e o texto', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await abrir({ viewport: { width: 1440, height: 900 } })
    try {
      const renderVisivel = () => pagina.locator('.personalizacao__figura img:visible')
      const textoVisivel = () => pagina.locator('.uso-descricao p:visible')
      const vistos = new Set()
      for (const uso of USOS) {
        await pagina.locator(`button[data-uso="${uso}"]`).click()
        for (const outro of USOS) {
          const esperado = String(outro === uso)
          assert.equal(await pagina.locator(`button[data-uso="${outro}"]`).getAttribute('aria-pressed'), esperado)
        }
        assert.equal(await renderVisivel().count(), 1)
        assert.equal(await textoVisivel().count(), 1)
        const src = await renderVisivel().getAttribute('src')
        assert.ok(src.includes(`uso-${uso}`), `render de ${uso}: ${src}`)
        await pagina.waitForFunction(() => [...document.querySelectorAll('.personalizacao__figura img')].find((img) => !img.hidden)?.complete)
        assert.ok(await renderVisivel().evaluate((img) => img.naturalWidth > 0), `render de ${uso} carregou`)
        vistos.add(await textoVisivel().innerText())
      }
      assert.equal(vistos.size, USOS.length, 'um texto diferente por uso')
    } finally {
      await contexto.close()
    }
  })

  test('nenhuma requisição com erro e console sem erro, em 1440 e 390', { timeout: 90_000 }, async () => {
    for (const opcoes of [{ viewport: { width: 1440, height: 900 } }, CELULAR]) {
      const { contexto, pagina, problemas } = await abrir(opcoes)
      try {
        await percorrerAPagina(pagina)
        assert.deepEqual(problemas, [])
      } finally {
        await contexto.close()
      }
    }
  })

  for (const largura of LARGURAS_SEM_ROLAGEM_LATERAL) {
    test(`${largura}px: sem rolagem horizontal e nenhum elemento além da borda`, { timeout: 60_000 }, async () => {
      const { contexto, pagina } = await abrir({ viewport: { width: largura, height: 900 } })
      try {
        await percorrerAPagina(pagina)
        const medidas = await pagina.evaluate(() => {
          const janela = window.innerWidth
          const passaDaBorda = (elemento) => elemento.getBoundingClientRect().right > janela + 1 && elemento.getBoundingClientRect().width > 0
          // Um elemento que passa da borda mas está dentro de um ancestral que corta o excesso não gera rolagem.
          const cortadoPorAncestral = (elemento) => {
            for (let pai = elemento.parentElement; pai && pai !== document.body; pai = pai.parentElement) {
              if (['clip', 'hidden'].includes(getComputedStyle(pai).overflowX) && !passaDaBorda(pai)) return true
            }
            return false
          }
          const alemDaBorda = [...document.querySelectorAll('body *')]
            .filter((elemento) => passaDaBorda(elemento) && !cortadoPorAncestral(elemento))
            .map((elemento) => `${elemento.tagName.toLowerCase()}.${elemento.className}`)
          const margemDoRodape = document.querySelector('.logo--rodape').getBoundingClientRect().left
          return { largura: document.documentElement.scrollWidth, janela, alemDaBorda, margemDoRodape }
        })
        assert.ok(medidas.largura <= medidas.janela, `scrollWidth ${medidas.largura} > ${medidas.janela}`)
        assert.deepEqual(medidas.alemDaBorda, [])
        assert.ok(medidas.margemDoRodape >= 20, `rodapé a ${medidas.margemDoRodape}px da borda`)
      } finally {
        await contexto.close()
      }
    })
  }
})

describe('tela de carregamento', () => {
  const visivel = (pagina) => pagina.locator('.carregamento').evaluate((tela) => getComputedStyle(tela).visibility === 'visible')

  test('cobre a página desde o começo e sai no prazo mesmo se o 3D nunca responder', async () => {
    const contexto = await chrome.newContext()
    const pagina = await contexto.newPage()
    try {
      // O módulo da página fica pendente: é o pior caso, nem `com-3d` nem `sem-3d` chegam.
      await pagina.route('**/*.js', () => {})
      await pagina.goto(enderecoDaPagina, { waitUntil: 'commit' })
      await pagina.locator('.carregamento').waitFor({ state: 'visible' })
      await pagina.locator('.carregamento').waitFor({ state: 'hidden', timeout: 8000 })
    } finally {
      await contexto.close()
    }
  })

  test('sai assim que a página desiste do 3D, e nunca aparece sem JavaScript', async () => {
    const { contexto, pagina } = await abrir()
    await pagina.waitForFunction(() => document.documentElement.classList.contains('sem-3d'))
    await pagina.locator('.carregamento').waitFor({ state: 'hidden', timeout: 2000 })
    await contexto.close()

    const semJs = await abrir({ javaScriptEnabled: false })
    assert.equal(await visivel(semJs.pagina), false)
    await semJs.contexto.close()
  })
})
