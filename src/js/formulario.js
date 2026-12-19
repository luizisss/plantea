// Formulário de demonstração (#pedido): valida no navegador e vai para obrigado/. Nada é enviado nem guardado (D-12).

export const USOS_VALIDOS = Object.freeze(['dia-a-dia', 'corrida', 'trabalho'])

export const MENSAGENS = Object.freeze({
  nomeVazio: 'Escreva seu nome.',
  nomeForaDoTamanho: 'O nome precisa ter entre 2 e 80 caracteres.',
  emailVazio: 'Escreva seu e-mail.',
  emailInvalido: 'Confira o e-mail. Ele precisa ter o formato nome@exemplo.com.',
  tamanho: 'Escolha o tamanho do calçado, do 34 ao 46.',
  uso: 'Escolha para que você vai usar a palmilha.',
  resumo: 'Confira os campos marcados antes de continuar.',
})

const NOME_MINIMO = 2
const NOME_MAXIMO = 80
const TAMANHO_MINIMO = 34
const TAMANHO_MAXIMO = 46
const FORMATO_DE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validarNome(nome) {
  const limpo = String(nome ?? '').trim()
  if (limpo === '') return MENSAGENS.nomeVazio
  if (limpo.length < NOME_MINIMO || limpo.length > NOME_MAXIMO) return MENSAGENS.nomeForaDoTamanho
  return null
}

function validarEmail(email) {
  const limpo = String(email ?? '').trim()
  if (limpo === '') return MENSAGENS.emailVazio
  if (!FORMATO_DE_EMAIL.test(limpo)) return MENSAGENS.emailInvalido
  return null
}

function validarTamanho(tamanho) {
  const texto = String(tamanho ?? '').trim()
  const numero = Number(texto)
  const valido = texto !== '' && Number.isInteger(numero) && numero >= TAMANHO_MINIMO && numero <= TAMANHO_MAXIMO
  return valido ? null : MENSAGENS.tamanho
}

function validarUso(uso) {
  return USOS_VALIDOS.includes(uso) ? null : MENSAGENS.uso
}

/**
 * Validação pura do pedido de demonstração.
 * @param {{ nome?: string, email?: string, tamanho?: string | number, uso?: string }} pedido
 * @returns {{ valido: boolean, erros: Record<string, string> }} `erros` só tem os campos com problema
 */
export function validarPedido({ nome, email, tamanho, uso }) {
  const resultados = { nome: validarNome(nome), email: validarEmail(email), tamanho: validarTamanho(tamanho), uso: validarUso(uso) }
  const erros = Object.fromEntries(Object.entries(resultados).filter(([, mensagem]) => mensagem !== null))
  return { valido: Object.keys(erros).length === 0, erros }
}

/** Campos do formulário na ordem em que aparecem; `foco` é o elemento que recebe o foco quando há erro. */
function campos(formulario) {
  const radios = [...formulario.querySelectorAll('#pedido-uso input[type="radio"]')]
  return {
    nome: { dono: formulario.querySelector('#pedido-nome'), foco: formulario.querySelector('#pedido-nome') },
    email: { dono: formulario.querySelector('#pedido-email'), foco: formulario.querySelector('#pedido-email') },
    tamanho: { dono: formulario.querySelector('#pedido-tamanho'), foco: formulario.querySelector('#pedido-tamanho') },
    uso: { dono: formulario.querySelector('#pedido-uso'), foco: radios[0] },
  }
}

function lerPedido(formulario) {
  return {
    nome: formulario.querySelector('#pedido-nome').value,
    email: formulario.querySelector('#pedido-email').value,
    tamanho: formulario.querySelector('#pedido-tamanho').value,
    uso: formulario.querySelector('#pedido-uso input:checked')?.value ?? '',
  }
}

function criarMensagem(id) {
  const mensagem = document.createElement('p')
  mensagem.id = id
  mensagem.className = 'campo__erro'
  mensagem.hidden = true
  return mensagem
}

function mostrarErro({ dono }, texto, mensagem) {
  mensagem.textContent = texto ?? ''
  mensagem.hidden = texto === undefined
  if (texto === undefined) {
    dono.removeAttribute('aria-invalid')
    dono.removeAttribute('aria-describedby')
  } else {
    dono.setAttribute('aria-invalid', 'true')
    dono.setAttribute('aria-describedby', mensagem.id)
  }
}

/** Rádios sem `name` não se excluem sozinhos: marcar um desmarca os outros. */
function ligarEscolhaUnicaDoUso(formulario) {
  const radios = [...formulario.querySelectorAll('#pedido-uso input[type="radio"]')]
  for (const radio of radios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return
      for (const outro of radios) if (outro !== radio) outro.checked = false
    })
  }
}

/**
 * Liga a validação e a navegação ao formulário.
 * @param {HTMLFormElement} formulario
 * @param {{ irPara: () => void }} navegacao chamada no envio válido; leva à página de obrigado, sem parâmetros
 */
export function ligarFormulario(formulario, { irPara }) {
  formulario.noValidate = true
  ligarEscolhaUnicaDoUso(formulario)

  const porCampo = campos(formulario)
  const resumo = document.createElement('p')
  resumo.className = 'pedido__resumo'
  resumo.setAttribute('role', 'alert')
  formulario.prepend(resumo)

  const mensagens = Object.fromEntries(
    Object.keys(porCampo).map((campo) => {
      const mensagem = criarMensagem(`pedido-${campo}-erro`)
      porCampo[campo].dono.after(mensagem)
      return [campo, mensagem]
    }),
  )

  let jaTentouEnviar = false

  function mostrarErros(erros) {
    for (const campo of Object.keys(porCampo)) mostrarErro(porCampo[campo], erros[campo], mensagens[campo])
    resumo.textContent = Object.keys(erros).length > 0 ? MENSAGENS.resumo : ''
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault()
    jaTentouEnviar = true
    const { valido, erros } = validarPedido(lerPedido(formulario))
    mostrarErros(erros)
    if (!valido) {
      const primeiro = Object.keys(porCampo).find((campo) => erros[campo])
      porCampo[primeiro].foco.focus()
      return
    }
    irPara()
  })

  const revalidarDepoisDeEditar = () => {
    if (jaTentouEnviar) mostrarErros(validarPedido(lerPedido(formulario)).erros)
  }
  formulario.addEventListener('input', revalidarDepoisDeEditar)
  formulario.addEventListener('change', revalidarDepoisDeEditar)
}
