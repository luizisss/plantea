import '../estilos/base.css'
import '../estilos/componentes.css'
import '../estilos/secoes.css'
import '../estilos/formulario.css'
import { ligarPersonalizacao } from './personalizacao.js'

document.documentElement.classList.add('js')

const personalizacao = document.querySelector('[data-personalizacao]')
if (personalizacao) ligarPersonalizacao(personalizacao)
