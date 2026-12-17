import assert from 'node:assert/strict'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'
import { localizarBlender } from '../../scripts/blender.mjs'

const existeSo = (...caminhos) => (caminho) => caminhos.includes(caminho)

test('usa BLENDER quando aponta para um arquivo existente', () => {
  const ambiente = { BLENDER: '/opt/blender/blender', PATH: '/usr/bin' }
  assert.equal(localizarBlender(ambiente, existeSo('/opt/blender/blender', join('/usr/bin', 'blender')), ['blender']), '/opt/blender/blender')
})

test('falha com BLENDER apontando para arquivo inexistente, sem cair no PATH', () => {
  const ambiente = { BLENDER: '/nao/existe', PATH: '/usr/bin' }
  assert.throws(() => localizarBlender(ambiente, existeSo(join('/usr/bin', 'blender')), ['blender']), /BLENDER aponta/)
})

test('sem BLENDER, usa o primeiro blender do PATH', () => {
  const ambiente = { PATH: ['/a', '/b', '/c'].join(delimiter) }
  const achado = localizarBlender(ambiente, existeSo(join('/b', 'blender'), join('/c', 'blender')), ['blender'])
  assert.equal(achado, join('/b', 'blender'))
})

test('sem BLENDER e sem blender no PATH, falha dizendo como configurar', () => {
  assert.throws(() => localizarBlender({ PATH: '/a' }, () => false, ['blender']), /Defina BLENDER/)
})

test('sem PATH nenhum, falha dizendo como configurar', () => {
  assert.throws(() => localizarBlender({}, () => false, ['blender']), /Defina BLENDER/)
})
