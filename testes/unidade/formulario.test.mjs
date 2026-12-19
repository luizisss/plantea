// Validação pura do formulário de demonstração: uma regra por teste, mensagens do COPY.md seção 11.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { MENSAGENS, validarPedido } from '../../src/js/formulario.js'

const PEDIDO_VALIDO = { nome: 'Ana Souza', email: 'ana@exemplo.com', tamanho: '38', uso: 'corrida' }
const com = (alteracao) => validarPedido({ ...PEDIDO_VALIDO, ...alteracao })

describe('validarPedido', () => {
  test('pedido completo é válido e não tem erros', () => {
    assert.deepEqual(validarPedido(PEDIDO_VALIDO), { valido: true, erros: {} })
  })

  test('pedido vazio tem os quatro erros', () => {
    const { valido, erros } = validarPedido({ nome: '', email: '', tamanho: '', uso: '' })
    assert.equal(valido, false)
    assert.deepEqual(erros, { nome: MENSAGENS.nomeVazio, email: MENSAGENS.emailVazio, tamanho: MENSAGENS.tamanho, uso: MENSAGENS.uso })
  })

  test('campos ausentes contam como vazios', () => {
    assert.equal(Object.keys(validarPedido({}).erros).length, 4)
  })

  describe('nome', () => {
    test('só espaços é vazio', () => assert.equal(com({ nome: '    ' }).erros.nome, MENSAGENS.nomeVazio))
    test('1 caractere depois de tirar espaços é curto', () => assert.equal(com({ nome: '  A  ' }).erros.nome, MENSAGENS.nomeForaDoTamanho))
    test('2 caracteres é aceito', () => assert.equal(com({ nome: 'Jo' }).valido, true))
    test('80 caracteres é aceito, com espaços nas pontas', () => assert.equal(com({ nome: ` ${'a'.repeat(80)} ` }).valido, true))
    test('81 caracteres é longo', () => assert.equal(com({ nome: 'a'.repeat(81) }).erros.nome, MENSAGENS.nomeForaDoTamanho))
  })

  describe('e-mail', () => {
    test('vazio', () => assert.equal(com({ email: '' }).erros.email, MENSAGENS.emailVazio))
    test('só espaços é vazio', () => assert.equal(com({ email: '  ' }).erros.email, MENSAGENS.emailVazio))
    for (const invalido of ['ana', 'ana@', '@exemplo.com', 'ana@exemplo', 'ana @exemplo.com', 'ana@@exemplo.com']) {
      test(`"${invalido}" tem formato inválido`, () => assert.equal(com({ email: invalido }).erros.email, MENSAGENS.emailInvalido))
    }
    test('formato nome@exemplo.com.br é aceito', () => assert.equal(com({ email: 'ana.souza@exemplo.com.br' }).valido, true))
  })

  describe('tamanho', () => {
    test('vazio', () => assert.equal(com({ tamanho: '' }).erros.tamanho, MENSAGENS.tamanho))
    for (const fora of ['33', '47', '0', '-40']) {
      test(`${fora} está fora de 34 a 46`, () => assert.equal(com({ tamanho: fora }).erros.tamanho, MENSAGENS.tamanho))
    }
    for (const dentro of ['34', '46', 40, '40']) {
      test(`${dentro} é aceito`, () => assert.equal(com({ tamanho: dentro }).valido, true))
    }
    test('não inteiro é recusado', () => assert.equal(com({ tamanho: '38.5' }).erros.tamanho, MENSAGENS.tamanho))
    test('texto é recusado', () => assert.equal(com({ tamanho: 'grande' }).erros.tamanho, MENSAGENS.tamanho))
  })

  describe('uso', () => {
    test('vazio', () => assert.equal(com({ uso: '' }).erros.uso, MENSAGENS.uso))
    test('valor fora dos três é recusado', () => assert.equal(com({ uso: 'futebol' }).erros.uso, MENSAGENS.uso))
    for (const uso of ['dia-a-dia', 'corrida', 'trabalho']) {
      test(`${uso} é aceito`, () => assert.equal(com({ uso }).valido, true))
    }
  })

  test('um erro não esconde os outros nem acusa campo válido', () => {
    assert.deepEqual(Object.keys(com({ email: 'x', uso: '' }).erros).sort(), ['email', 'uso'])
  })
})
