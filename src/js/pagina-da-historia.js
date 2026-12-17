import { ETAPAS } from '../3d/cena/roteiro.js'
import { acompanharCursor } from './cursor.js'
import { acompanharEtapas } from './etapas.js'
import { acompanharProgresso, marcarSecaoAtual } from './navegacao-da-historia.js'
import { CONSULTA_PONTEIRO_FINO, iniciarRolagem } from './rolagem.js'
import { acenderPalavraPorPalavra } from './texto-aceso.js'

/**
 * Liga a parte HTML da história, comum a toda página com a palmilha: classes do `<html>`, rolagem
 * (Lenis só com mouse e sem movimento reduzido, D-18), etapas das seções presas, texto que acende,
 * barra de progresso e menu.
 * @returns {{ movimentoReduzido: boolean, ponteiroFino: boolean, rolagem: ReturnType<typeof iniciarRolagem> }}
 */
export function prepararPaginaDaHistoria() {
  const raiz = document.documentElement
  raiz.classList.add('js')
  const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
  raiz.classList.toggle('movimento-reduzido', movimentoReduzido)
  const ponteiroFino = matchMedia(CONSULTA_PONTEIRO_FINO).matches

  const rolagem = iniciarRolagem({ suave: ponteiroFino && !movimentoReduzido })
  for (const secao of document.querySelectorAll('[data-etapas]')) {
    acompanharEtapas(secao, ETAPAS[secao.dataset.cena])
  }
  for (const paragrafo of document.querySelectorAll('[data-texto-aceso]')) {
    acenderPalavraPorPalavra(paragrafo, { movimentoReduzido })
  }
  acompanharProgresso(document.querySelector('.progresso__barra'))
  marcarSecaoAtual(document.querySelector('.menu'))
  return { movimentoReduzido, ponteiroFino, rolagem }
}

/**
 * Partes da página que a experiência 3D usa (canvas `.palco`, seções `[data-cena]`, rótulos
 * `.rotulos [data-camada]`), no formato de `iniciarExperiencia3d`.
 * @param {{ movimentoReduzido: boolean, ponteiroFino: boolean }} preferencias
 */
export function partesDaCena({ movimentoReduzido, ponteiroFino }) {
  return {
    canvas: document.querySelector('.palco'),
    secoes: [...document.querySelectorAll('[data-cena]')],
    rotulos: Object.fromEntries(
      [...document.querySelectorAll('.rotulos [data-camada]')].map((elemento) => [elemento.dataset.camada, elemento]),
    ),
    movimentoReduzido,
    cursor: ponteiroFino && !movimentoReduzido ? acompanharCursor() : null,
  }
}
