import '../estilos/base.css'
import '../estilos/componentes.css'
import '../estilos/secoes.css'
import '../estilos/formulario.css'
import { carregarExperiencia3d } from './carregamento-do-3d.js'
import { ligarFormulario } from './formulario.js'
import { ligarPersonalizacao } from './personalizacao.js'

document.documentElement.classList.add('js')

const secaoDaPersonalizacao = document.querySelector('[data-personalizacao]')
const personalizacao = secaoDaPersonalizacao ? ligarPersonalizacao(secaoDaPersonalizacao) : null

const formularioDoPedido = document.querySelector('form#pedido')
if (formularioDoPedido) ligarFormulario(formularioDoPedido, { irPara: () => location.assign(`${import.meta.env.BASE_URL}obrigado/`) })

const carga = carregarExperiencia3d({ personalizacao })

/** Gancho para o teste automatizado: o estado da cena e a rolagem, só com `?teste` na URL. */
function ganchoDeTeste() {
  let carregado = null
  const pronto = carga.then((resultado) => {
    carregado = resultado
    return { motivo: resultado.motivo }
  })
  return {
    pronto,
    get lenisAtivo() {
      return carregado?.preferencias.rolagem.lenisAtivo
    },
    get movimentoReduzido() {
      return carregado?.preferencias.movimentoReduzido
    },
    rolarPara: (y) => carregado.preferencias.rolagem.rolarPara(y),
    estado: () => carregado?.experiencia?.estado() ?? null,
  }
}

if (new URLSearchParams(location.search).has('teste')) window.__plantea = ganchoDeTeste()
