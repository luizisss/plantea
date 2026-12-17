// Experiência 3D com o design da direção E (amostras/experiencia-design.html).
// Os casos comuns rodam com ?3d=sempre: numa GPU fraca a página recuaria para o modo sem 3D (D-08, item 5)
// e não haveria cena para conferir. O recuo é testado à parte, forçado por ?quadros-minimos (só com ?teste),
// para o resultado não depender da placa de vídeo da máquina.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { AMOSTRAS } from './ambiente.mjs'
import { estadoDa, prepararAmostra, TELAS, testarExperiencia } from './casos-da-experiencia.mjs'

/** Janela da média (3 s) + aquecimento (0,5 s) + folga. */
const ESPERA_DA_DECISAO_MS = 8000
const FORCAR_QUADROS_BAIXOS = '&quadros-minimos=1000'
const MANTER_3D = '&3d=sempre'

describe('experiência 3D com o design da direção E', () => {
  const amostra = prepararAmostra(AMOSTRAS.design)
  testarExperiencia(amostra, MANTER_3D)

  test('abaixo do mínimo de quadros, sai do 3D com aviso discreto e registra o recuo', { timeout: 60_000 }, async () => {
    const { contexto, pagina, erros, motivo } = await amostra.abrirPagina(TELAS.largo, FORCAR_QUADROS_BAIXOS)
    try {
      assert.equal(motivo, null, 'o 3D começa rodando')
      await pagina.waitForFunction(() => window.__plantea.recuo().disparou, null, { timeout: ESPERA_DA_DECISAO_MS })
      const recuo = await pagina.evaluate(() => window.__plantea.recuo())
      assert.equal(recuo.abaixo, true)
      assert.ok(recuo.media > 0, `média registrada (${recuo.media})`)
      const classes = await pagina.evaluate(() => [...document.documentElement.classList])
      assert.ok(classes.includes('sem-3d') && !classes.includes('com-3d'), `classes: ${classes}`)
      assert.equal(await pagina.isVisible('.aviso-recuo'), true, 'aviso de quadros baixos visível')
      assert.equal(await pagina.isVisible('.palco'), false, 'canvas escondido')
      assert.equal(await estadoDa(pagina), null, 'experiência destruída')
      await pagina.click('.aviso-recuo__fechar')
      assert.equal(await pagina.isVisible('.aviso-recuo'), false, 'o aviso fecha')
      assert.equal(await pagina.isVisible('h1'), true)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('com ?3d=sempre, a média baixa é registrada mas o 3D continua', { timeout: 60_000 }, async () => {
    const { contexto, pagina, erros } = await amostra.abrirPagina(TELAS.largo, MANTER_3D + FORCAR_QUADROS_BAIXOS)
    try {
      await pagina.waitForFunction(() => window.__plantea.recuo().abaixo, null, { timeout: ESPERA_DA_DECISAO_MS })
      assert.equal((await pagina.evaluate(() => window.__plantea.recuo())).disparou, false)
      const estado = await estadoDa(pagina)
      assert.equal(estado.quadrosIniciais.abaixo, true, 'a interface da experiência expõe a média baixa')
      assert.equal(await pagina.evaluate(() => document.documentElement.classList.contains('com-3d')), true)
      assert.equal(await pagina.isVisible('.aviso-recuo'), false)
      assert.deepEqual(erros, [])
    } finally {
      await contexto.close()
    }
  })

  test('fontes locais: Anton, Fraunces itálico e DM Sans carregam do próprio site, sem requisição externa', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await amostra.abrirPagina(TELAS.largo, MANTER_3D)
    try {
      const pedidos = []
      pagina.on('request', (pedido) => pedidos.push(pedido.url()))
      await pagina.reload()
      await pagina.evaluate(() => document.fonts.ready)
      const carregadas = await pagina.evaluate(() =>
        [...document.fonts].filter((fonte) => fonte.status === 'loaded').map((fonte) => `${fonte.family.replaceAll('"', '')} ${fonte.style}`),
      )
      for (const esperada of ['Anton normal', 'Fraunces italic', 'DM Sans normal']) {
        assert.ok(carregadas.includes(esperada), `${esperada} entre ${carregadas}`)
      }
      // blob: e data: são gerados na própria página (texturas do GLB); só endereços de rede contam.
      const origem = new URL(pagina.url()).origin
      const externos = pedidos.filter((url) => /^https?:/.test(url) && new URL(url).origin !== origem)
      assert.deepEqual(externos, [], 'nenhuma requisição fora do site')
    } finally {
      await contexto.close()
    }
  })
})
