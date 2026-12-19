// Experiência 3D com o design da direção E (amostras/experiencia-design.html).
// Os casos comuns (roteiro, rolagem, modo leve, modo sem WebGL) vêm de casos-da-experiencia.mjs; o modo leve é
// forçado por ?quadros-minimos (só com ?teste), para o resultado não depender da placa de vídeo da máquina.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { AMOSTRAS } from './ambiente.mjs'
import { prepararAmostra, TELAS, testarExperiencia } from './casos-da-experiencia.mjs'

describe('experiência 3D com o design da direção E', () => {
  const amostra = prepararAmostra(AMOSTRAS.design)
  testarExperiencia(amostra)

  test('fontes locais: Anton, Fraunces itálico e DM Sans carregam do próprio site, sem requisição externa', { timeout: 60_000 }, async () => {
    const { contexto, pagina } = await amostra.abrirPagina(TELAS.largo)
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
