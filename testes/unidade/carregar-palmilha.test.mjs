import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, Mesh, Object3D } from 'three'
import { extrairPalmilha, NOMES_CAMADAS } from '../../src/3d/modelo/carregar.js'

function cenaDoContrato({ semNomes = [] } = {}) {
  const grupo = new Group()
  for (const nome of NOMES_CAMADAS) {
    const camada = new Mesh()
    camada.name = nome
    const ancora = new Object3D()
    ancora.name = `ancora_${nome}`
    camada.add(ancora)
    grupo.add(camada)
  }
  for (const nome of semNomes) grupo.getObjectByName(nome).name = ''
  return grupo
}

test('separa as três camadas pelo nome', () => {
  const { camadas } = extrairPalmilha(cenaDoContrato())
  assert.deepEqual(Object.keys(camadas), NOMES_CAMADAS)
  for (const nome of NOMES_CAMADAS) assert.equal(camadas[nome].name, nome)
})

test('separa as três âncoras pelo nome da camada', () => {
  const { ancoras } = extrairPalmilha(cenaDoContrato())
  for (const nome of NOMES_CAMADAS) assert.equal(ancoras[nome].name, `ancora_${nome}`)
})

test('devolve o próprio grupo importado', () => {
  const grupo = cenaDoContrato()
  assert.equal(extrairPalmilha(grupo).grupo, grupo)
})

test('falha nomeando cada nome do contrato que faltar', () => {
  assert.throws(
    () => extrairPalmilha(cenaDoContrato({ semNomes: ['amortecimento', 'ancora_cobertura'] })),
    /faltam: amortecimento, ancora_cobertura/,
  )
})
