import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { LADOS_DO_PMREM, montarAmbiente } from '../../src/3d/cena/ambiente.js'
import { aquecerGpu } from '../../src/js/aquecer-gpu.js'

const lerArquivo = async () => new Uint8Array(await readFile(new URL('../../public/modelos/ambiente.bin', import.meta.url))).buffer

test('ambiente de luz: o arquivo vira um cubo com todos os níveis, cada um do seu tamanho', async () => {
  const textura = montarAmbiente(await lerArquivo())
  assert.equal(textura.isPMREMTexture, true)
  assert.equal(textura.image.length, 6)
  for (const face of textura.image) {
    assert.deepEqual(face.mipmaps.map(({ width }) => width), [...LADOS_DO_PMREM])
    for (const { width, height, data } of face.mipmaps) {
      assert.equal(data.length, width * height * 4)
      assert.ok(data.some((valor) => valor > 0))
    }
  }
})

test('ambiente de luz: arquivo de tamanho errado falha com clareza', () => {
  assert.throws(() => montarAmbiente(new ArrayBuffer(10)), /fora do contrato/)
})

test('aquecer a GPU: termina com resposta, com erro, sem resposta e sem suporte a trabalhador', async () => {
  let encerrados = 0
  const trabalhador = (aoLigar) => () => {
    const falso = { terminate: () => (encerrados += 1) }
    setTimeout(() => aoLigar(falso))
    return falso
  }
  await aquecerGpu(trabalhador((t) => t.onmessage()), 1000)
  await aquecerGpu(trabalhador((t) => t.onerror()), 1000)
  await aquecerGpu(trabalhador(() => {}), 10)
  assert.equal(encerrados, 3)
  await aquecerGpu(() => {
    throw new Error('sem suporte')
  })
})
