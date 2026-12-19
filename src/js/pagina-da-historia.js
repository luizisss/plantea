import { DEGRAUS_LEVES } from '../3d/cena/degraus-leves.js'
import { ETAPAS } from '../3d/cena/roteiro.js'
import { acompanharCursor } from './cursor.js'
import { acompanharEtapas } from './etapas.js'
import { acompanharProgresso, marcarSecaoAtual } from './navegacao-da-historia.js'
import { CONSULTA_PONTEIRO_FINO, iniciarRolagem } from './rolagem.js'
import { acenderPalavraPorPalavra } from './texto-aceso.js'

/**
 * Liga a parte HTML da história, comum a toda página com a palmilha: classes do `<html>`, rolagem
 * (Lenis só com mouse e sem movimento reduzido, D-18), etapas das seções presas, texto que acende,
 * e, nas páginas que os têm, barra de progresso e menu.
 * @returns {{ movimentoReduzido: boolean, ponteiroFino: boolean, rolagem: ReturnType<typeof iniciarRolagem>,
 *   etapas: Record<string, ReturnType<typeof acompanharEtapas>>,
 *   textosAcesos: ReturnType<typeof acenderPalavraPorPalavra>[] }} `etapas` por nome da cena da seção presa
 */
export function prepararPaginaDaHistoria() {
  const raiz = document.documentElement
  raiz.classList.add('js')
  const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
  raiz.classList.toggle('movimento-reduzido', movimentoReduzido)
  const ponteiroFino = matchMedia(CONSULTA_PONTEIRO_FINO).matches

  const rolagem = iniciarRolagem({ suave: ponteiroFino && !movimentoReduzido })
  const etapas = {}
  for (const secao of document.querySelectorAll('[data-etapas]')) {
    etapas[secao.dataset.cena] = acompanharEtapas(secao, ETAPAS[secao.dataset.cena])
  }
  const textosAcesos = [...document.querySelectorAll('[data-texto-aceso]')].map((paragrafo) =>
    acenderPalavraPorPalavra(paragrafo, { movimentoReduzido }),
  )
  const barraDeProgresso = document.querySelector('.progresso__barra')
  if (barraDeProgresso) acompanharProgresso(barraDeProgresso)
  const menu = document.querySelector('.menu')
  if (menu) marcarSecaoAtual(menu)
  return { movimentoReduzido, ponteiroFino, rolagem, etapas, textosAcesos }
}

/**
 * Parte da página em cada degrau do modo leve (D-08, item 4): a classe `3d-leve` no `<html>` desde o primeiro
 * degrau, e o texto sem animação por palavra no último. O 3D nunca sai, então `sem-3d` não entra aqui.
 * @param {{ textosAcesos: { deixarAceso: () => void }[] }} preferencias
 * @returns {(degrau: string) => void}
 */
function reagirAoDegrauLeve({ textosAcesos }) {
  return (degrau) => {
    document.documentElement.classList.add('3d-leve')
    if (degrau === DEGRAUS_LEVES.efeitosLeves) textosAcesos.forEach((texto) => texto.deixarAceso())
  }
}

/**
 * Partes da página que a experiência 3D usa (canvas `.palco`, seções `[data-cena]`, rótulos
 * `.rotulos [data-camada]`) e a reação da página ao modo leve, no formato de `iniciarExperiencia3d`.
 * @param {ReturnType<typeof prepararPaginaDaHistoria>} preferencias
 */
export function partesDaCena(preferencias) {
  const { movimentoReduzido, ponteiroFino } = preferencias
  return {
    canvas: document.querySelector('.palco'),
    secoes: [...document.querySelectorAll('[data-cena]')],
    rotulos: Object.fromEntries(
      [...document.querySelectorAll('.rotulos [data-camada]')].map((elemento) => [elemento.dataset.camada, elemento]),
    ),
    movimentoReduzido,
    cursor: ponteiroFino && !movimentoReduzido ? acompanharCursor() : null,
    aoDegrauLeve: reagirAoDegrauLeve(preferencias),
  }
}
