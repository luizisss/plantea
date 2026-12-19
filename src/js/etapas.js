import { etapaNaFracao } from '../3d/cena/coreografia.js'
import { FIM_DA_SECAO, INICIO_DA_SECAO } from './posicao-na-pagina.js'
import { ScrollTrigger } from './rolagem.js'

const CLASSE_ATIVA = 'ativa'

/**
 * Troca o texto de uma seção presa conforme a rolagem: o elemento `[data-etapa="nome"]` cuja faixa
 * (em fração do progresso da seção) contém o progresso atual recebe a classe `ativa`.
 * @param {HTMLElement} secao
 * @param {Record<string, [number, number]>} etapas faixas por nome de etapa
 * @returns {{ ativa: () => string|null }} `ativa` devolve o nome da etapa atual (quem desenha lê a cada quadro)
 */
export function acompanharEtapas(secao, etapas) {
  const elementos = [...secao.querySelectorAll('[data-etapa]')]
  let etapaAtiva = null
  const marcar = (fracao) => {
    etapaAtiva = etapaNaFracao(etapas, fracao)
    for (const elemento of elementos) elemento.classList.toggle(CLASSE_ATIVA, elemento.dataset.etapa === etapaAtiva)
  }
  const gatilho = ScrollTrigger.create({
    trigger: secao,
    start: INICIO_DA_SECAO,
    end: FIM_DA_SECAO,
    onUpdate: (proprio) => marcar(proprio.progress),
    onRefresh: (proprio) => marcar(proprio.progress),
  })
  marcar(gatilho.progress)
  return { ativa: () => etapaAtiva }
}
