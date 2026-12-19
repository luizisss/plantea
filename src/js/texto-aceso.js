import { ScrollTrigger } from './rolagem.js'

const CLASSE_PALAVRA = 'palavra'
const CLASSE_ACESA = 'acesa'

function separarPalavras(paragrafo) {
  const palavras = paragrafo.textContent.trim().split(/\s+/)
  paragrafo.textContent = ''
  return palavras.map((texto, indice) => {
    const palavra = document.createElement('span')
    palavra.className = CLASSE_PALAVRA
    palavra.textContent = texto
    paragrafo.append(palavra, indice < palavras.length - 1 ? ' ' : '')
    return palavra
  })
}

/**
 * Texto que acende palavra por palavra com a rolagem (referência eiaye.io/imersao).
 * Com movimento reduzido, o texto já aparece todo aceso.
 * @param {HTMLElement} paragrafo
 * @param {{ movimentoReduzido: boolean }} opcoes
 * @returns {{ deixarAceso: () => void }} `deixarAceso` (modo leve) para a animação e acende o texto todo
 */
export function acenderPalavraPorPalavra(paragrafo, { movimentoReduzido }) {
  const palavras = separarPalavras(paragrafo)
  const acender = (fracao) => {
    const acesas = Math.round(fracao * palavras.length)
    palavras.forEach((palavra, indice) => palavra.classList.toggle(CLASSE_ACESA, indice < acesas))
  }
  const gatilho = movimentoReduzido
    ? null
    : ScrollTrigger.create({
        trigger: paragrafo,
        start: 'top 80%',
        end: 'bottom 45%',
        onUpdate: (proprio) => acender(proprio.progress),
        onRefresh: (proprio) => acender(proprio.progress),
      })
  if (movimentoReduzido) acender(1)

  return {
    deixarAceso() {
      gatilho?.kill()
      acender(1)
    },
  }
}
