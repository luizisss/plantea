// Modo leve (D-08): quando o 3D começa leve, quando fica sem 3D e como os degraus avançam.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { criarDensidadeAdaptativa } from '../../src/3d/cena/densidade-adaptativa.js'
import { criarProgressaoDeDegraus, DEGRAUS_LEVES } from '../../src/3d/cena/degraus-leves.js'
import { motivoParaComecarLeve, motivoParaFicarSem3d } from '../../src/js/suporte-3d.js'

const telaCom = (tipos) => () => ({ getContext: (tipo) => (tipos.includes(tipo) ? {} : null) })
const telaQueFalha = () => {
  throw new Error('sem canvas')
}

test('com WebGL2 ou WebGL, o 3D roda', () => {
  assert.equal(motivoParaFicarSem3d(telaCom(['webgl2'])), null)
  assert.equal(motivoParaFicarSem3d(telaCom(['webgl'])), null)
})

test('sem WebGL, ou se o canvas nem abre, a página fica sem 3D', () => {
  assert.equal(motivoParaFicarSem3d(telaCom([])), 'sem-webgl')
  assert.equal(motivoParaFicarSem3d(telaQueFalha), 'sem-webgl')
})

test('economia de dados começa no modo leve, não sem 3D', () => {
  assert.equal(motivoParaComecarLeve({ connection: { saveData: true } }), 'economia-de-dados')
  assert.equal(motivoParaFicarSem3d(telaCom(['webgl2'])), null)
})

test('memória de 2 GB ou menos começa no modo leve; acima disso, não', () => {
  assert.equal(motivoParaComecarLeve({ deviceMemory: 2 }), 'pouca-memoria')
  assert.equal(motivoParaComecarLeve({ deviceMemory: 0.5 }), 'pouca-memoria')
  assert.equal(motivoParaComecarLeve({ deviceMemory: 4 }), null)
})

test('sem informação do aparelho (navegador sem as APIs), a cena começa completa', () => {
  assert.equal(motivoParaComecarLeve({}), null)
  assert.equal(motivoParaComecarLeve({ connection: { saveData: false } }), null)
})

test('os degraus saem um por vez, na ordem de D-08, e cada um uma única vez', () => {
  const progressao = criarProgressaoDeDegraus()
  assert.deepEqual(progressao.aplicados(), [])
  assert.equal(progressao.esgotada(), false)
  assert.equal(progressao.proximo(), DEGRAUS_LEVES.densidadeMinima)
  assert.equal(progressao.proximo(), DEGRAUS_LEVES.escaneamentoSimples)
  assert.equal(progressao.proximo(), DEGRAUS_LEVES.semSombraENemBrilho)
  assert.deepEqual(progressao.aplicados(), [
    DEGRAUS_LEVES.densidadeMinima,
    DEGRAUS_LEVES.escaneamentoSimples,
    DEGRAUS_LEVES.semSombraENemBrilho,
  ])
  assert.equal(progressao.proximo(), DEGRAUS_LEVES.efeitosLeves)
  assert.equal(progressao.esgotada(), true)
})

test('esgotados os degraus, a progressão não devolve mais nada nem repete degrau', () => {
  const progressao = criarProgressaoDeDegraus(['a', 'b'])
  progressao.proximo()
  progressao.proximo()
  assert.equal(progressao.proximo(), null)
  assert.equal(progressao.proximo(), null)
  assert.deepEqual(progressao.aplicados(), ['a', 'b'])
})

test('a lista de degraus aplicados é uma cópia: alterá-la não mexe na progressão', () => {
  const progressao = criarProgressaoDeDegraus(['a', 'b'])
  progressao.proximo()
  progressao.aplicados().push('x')
  assert.deepEqual(progressao.aplicados(), ['a'])
})

test('densidade fixada na mínima: devolve a mínima e a adaptação não sobe mais', () => {
  const densidade = criarDensidadeAdaptativa({ inicial: 2, minima: 0.6 })
  assert.equal(densidade.fixarNaMinima(), 0.6)
  assert.equal(densidade.densidade(), 0.6)
  // Muitas janelas de 60 fps seguidas subiriam a densidade se ela não estivesse fixada.
  for (let quadro = 0; quadro < 60 * 30; quadro++) {
    assert.equal(densidade.registrarQuadro(1 / 60), null)
  }
  assert.equal(densidade.densidade(), 0.6)
})
