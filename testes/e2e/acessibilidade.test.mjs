// Portão de acessibilidade (qualidade/portao-acessibilidade): axe nos níveis A e AA, títulos e teclado,
// nas três páginas do build servido em /plantea/. Só no Chromium: as regras do axe não dependem do navegador.
import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { preview } from 'vite'
import { abrirChrome, construirSeNecessario, esperarCena } from './ambiente.mjs'

const PORTA = 4182
const NIVEIS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const PAGINAS = { principal: '', obrigado: 'obrigado/', 404: '404.html' }
const LARGURAS = [1440, 390]

let servidor
let com3d
let sem3d

before(async () => {
  await construirSeNecessario()
  servidor = await preview({
    root: fileURLToPath(new URL('../../', import.meta.url)),
    logLevel: 'error',
    preview: { port: PORTA, strictPort: true, host: '127.0.0.1' },
  })
  ;[com3d, sem3d] = await Promise.all([abrirChrome(), abrirChrome({ semWebGL: true })])
})

after(async () => {
  await Promise.all([com3d?.close(), sem3d?.close()])
  await new Promise((resolver) => (servidor ? servidor.httpServer.close(resolver) : resolver()))
})

async function abrir(navegador, caminho, largura, reducedMotion = 'reduce') {
  const contexto = await navegador.newContext({ viewport: { width: largura, height: 900 }, reducedMotion })
  const pagina = await contexto.newPage()
  await pagina.goto(`http://127.0.0.1:${PORTA}/plantea/${caminho}?teste`, { waitUntil: 'load' })
  return pagina
}

async function assertSemViolacao(pagina) {
  const { violations } = await new AxeBuilder({ page: pagina }).withTags(NIVEIS).analyze()
  const resumo = violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.failureSummary}`).join(' | ')}`)
  assert.deepEqual(resumo, [])
}

describe('axe, níveis A e AA', () => {
  for (const [nome, caminho] of Object.entries(PAGINAS)) {
    for (const largura of LARGURAS) {
      test(`${nome} em ${largura} px, sem 3D`, async () => {
        const pagina = await abrir(sem3d, caminho, largura)
        await assertSemViolacao(pagina)
        await pagina.context().close()
      })
    }
  }

  test('principal com o 3D ligado', async () => {
    const pagina = await abrir(com3d, '', 1440)
    assert.equal((await esperarCena(pagina)).motivo, null)
    await assertSemViolacao(pagina)
    await pagina.context().close()
  })

  test('principal com as perguntas abertas e o formulário com erro', async () => {
    const pagina = await abrir(sem3d, '', 390)
    await pagina.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
    await pagina.click('#pedido button[type="submit"]')
    assert.ok((await pagina.locator('#pedido [aria-invalid="true"]').count()) > 0, 'o formulário deveria acusar erro')
    await assertSemViolacao(pagina)
    await pagina.context().close()
  })
})

// O fundo das seções coloridas é um ::before, e o axe não mede contraste sobre pseudoelemento.
// Aqui a mesma cor vai para a própria seção, só no teste, para todo texto ser medido.
const FUNDO_NA_SECAO = `
  .secao--roxa, .rodape { background: var(--roxo) !important; }
  .secao--lilas { background: var(--lilas) !important; }
  *::before, *::after { display: none !important; }
  .acento { background: none !important; }
  .aviso { position: static !important; }
`

describe('contraste sobre os fundos coloridos', () => {
  for (const [nome, caminho] of Object.entries(PAGINAS)) {
    test(`${nome}: todo texto é medido e passa em AA`, async () => {
      const pagina = await abrir(sem3d, caminho, 390)
      await pagina.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
      if (nome === 'principal') {
        // Preenchidos e inválidos: campo vazio não tem contraste para medir, e o erro precisa aparecer.
        await pagina.fill('#pedido-nome', 'A')
        await pagina.fill('#pedido-email', 'invalido')
        await pagina.click('#pedido button[type="submit"]')
      }
      await pagina.addStyleTag({ content: FUNDO_NA_SECAO })
      const { violations, incomplete } = await new AxeBuilder({ page: pagina }).withRules('color-contrast').analyze()
      const alvos = (regras) => regras.flatMap((r) => r.nodes.map((n) => `${n.target}: ${n.any[0]?.message}`))
      assert.deepEqual(alvos(violations), [])
      // A seta do botão é decorativa (aria-hidden) e o axe não mede esse caractere.
      assert.deepEqual(alvos(incomplete).filter((alvo) => !alvo.includes('span[aria-hidden="true"]:')), [])
      await pagina.context().close()
    })
  }
})

describe('estrutura e teclado', () => {
  for (const [nome, caminho] of Object.entries(PAGINAS)) {
    test(`${nome}: um h1 e títulos sem pular nível`, async () => {
      const pagina = await abrir(sem3d, caminho, 1440)
      const niveis = await pagina.$$eval('h1, h2, h3, h4, h5, h6', (titulos) => titulos.map((t) => Number(t.tagName[1])))
      assert.equal(niveis.filter((n) => n === 1).length, 1)
      niveis.forEach((nivel, i) => assert.ok(nivel <= (niveis[i - 1] ?? 0) + 1, `nível ${nivel} depois de ${niveis[i - 1]}`))
      assert.equal(await pagina.getAttribute('html', 'lang'), 'pt-BR')
      await pagina.context().close()
    })

    test(`${nome}: Tab passa por todos os controles, na ordem, com foco visível`, async () => {
      const pagina = await abrir(sem3d, caminho, 1440)
      const total = await pagina.evaluate(() => {
        const focaveis = [...document.querySelectorAll('a[href], button, input, select, textarea, summary')]
        window.__focaveis = focaveis.filter((e) => e.checkVisibility() && !e.disabled)
        return window.__focaveis.length
      })
      assert.ok(total > 0)
      for (let i = 0; i < total; i++) {
        await pagina.keyboard.press('Tab')
        const foco = await pagina.evaluate((i) => {
          const e = document.activeElement
          const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(e.closest('.opcao') ?? e)
          const { top, bottom } = e.getBoundingClientRect()
          return {
            naOrdem: e === window.__focaveis[i],
            visivel: (outlineStyle !== 'none' && parseFloat(outlineWidth) > 0) || boxShadow !== 'none',
            naTela: bottom > 0 && top < innerHeight,
            qual: e.outerHTML.slice(0, 90),
          }
        }, i)
        assert.deepEqual([foco.naOrdem, foco.visivel, foco.naTela], [true, true, true], `foco ${i}: ${foco.qual}`)
      }
      await pagina.context().close()
    })
  }

  test('principal com movimento: o foco já chega na tela, sem esperar a rolagem suave', async () => {
    const pagina = await abrir(com3d, '', 1440, 'no-preference')
    await esperarCena(pagina)
    const foraDaTela = []
    for (let i = 0; i < 12; i++) {
      await pagina.keyboard.press('Tab')
      const fora = await pagina.evaluate(async () => {
        await new Promise((resolver) => requestAnimationFrame(() => requestAnimationFrame(resolver)))
        const { top, bottom } = document.activeElement.getBoundingClientRect()
        return bottom > 0 && top < innerHeight ? '' : document.activeElement.outerHTML.slice(0, 90)
      })
      if (fora) foraDaTela.push(fora)
    }
    assert.deepEqual(foraDaTela, [])
    await pagina.context().close()
  })

  test('principal: voltando com Shift+Tab no celular, a faixa de aviso não cobre o foco', async () => {
    const pagina = await abrir(sem3d, '', 390)
    await pagina.focus('.rodape a')
    const cobertos = []
    for (let i = 0; i < 40; i++) {
      await pagina.keyboard.press('Shift+Tab')
      const coberto = await pagina.evaluate(() => {
        const e = document.activeElement
        if (e === document.body) return null
        return e.getBoundingClientRect().top < document.querySelector('.aviso').getBoundingClientRect().bottom ? e.outerHTML.slice(0, 90) : ''
      })
      if (coberto === null) break
      if (coberto) cobertos.push(coberto)
    }
    assert.deepEqual(cobertos, [])
    await pagina.context().close()
  })

  test('perguntas e usos respondem ao teclado', async () => {
    const pagina = await abrir(sem3d, '', 1440)
    await pagina.focus('.pergunta summary')
    await pagina.keyboard.press('Enter')
    assert.equal(await pagina.$eval('.pergunta', (d) => d.open), true)
    await pagina.focus('[data-uso="corrida"]')
    await pagina.keyboard.press('Space')
    assert.equal(await pagina.getAttribute('[data-uso="corrida"]', 'aria-pressed'), 'true')
    await pagina.context().close()
  })

  test('o canvas tem descrição e as três camadas têm rótulo em texto', async () => {
    const pagina = await abrir(com3d, '', 1440)
    await esperarCena(pagina)
    assert.equal(await pagina.getAttribute('canvas.palco', 'role'), 'img')
    assert.match(await pagina.getAttribute('canvas.palco', 'aria-label'), /arco.*concha.*três camadas/s)
    assert.deepEqual(await pagina.$$eval('.rotulos strong', (r) => r.map((e) => e.textContent)), ['Cobertura', 'Amortecimento', 'Base'])
    await pagina.context().close()
  })
})
