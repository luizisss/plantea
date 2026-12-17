import { FIM_DA_SECAO, INICIO_DA_SECAO } from './posicao-na-pagina.js'
import { ScrollTrigger } from './rolagem.js'

/**
 * Barra de progresso da rolagem: escala horizontal de 0 a 1 do topo ao fim da página.
 * @param {HTMLElement} barra
 */
export function acompanharProgresso(barra) {
  const marcar = (progresso) => {
    barra.style.transform = `scaleX(${progresso.toFixed(4)})`
  }
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (proprio) => marcar(proprio.progress),
    onRefresh: (proprio) => marcar(proprio.progress),
  })
}

/**
 * Menu flutuante: o link da seção em que a rolagem está recebe `aria-current`.
 * A seção atual é a última cujo início já passou do meio da tela; assim um salto (link, tecla End)
 * que cai exatamente na fronteira entre duas seções não deixa o menu marcando uma seção antiga.
 * @param {HTMLElement} menu com links `href="#id-da-secao"`
 */
export function marcarSecaoAtual(menu) {
  const itens = [...menu.querySelectorAll('a[href^="#"]')]
    .map((link) => ({ link, secao: document.querySelector(link.getAttribute('href')) }))
    .filter(({ secao }) => secao)
  const marcar = () => {
    const atual = itens.findLast(({ gatilho }) => gatilho?.progress > 0) ?? itens[0]
    for (const { link } of itens) link.toggleAttribute('aria-current', link === atual.link)
  }
  for (const item of itens) {
    item.gatilho = ScrollTrigger.create({
      trigger: item.secao,
      start: INICIO_DA_SECAO,
      end: FIM_DA_SECAO,
      onToggle: marcar,
      onRefresh: marcar,
    })
  }
  marcar()
}
