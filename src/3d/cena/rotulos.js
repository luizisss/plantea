import { Vector3 } from 'three'

/** A camada precisa ter andado este tanto na cascata para o rótulo dela aparecer. */
const PROGRESSO_MINIMO_PARA_ROTULO = 0.55
const MARGEM_DA_TELA = 0.92
/**
 * Largura reservada para o texto do rótulo à direita da âncora (px, com a linha de ligação). Se não couber
 * até a borda da tela, o rótulo vira para a esquerda (`data-lado="esquerda"`, lido pelo CSS).
 */
const ESPACO_DO_ROTULO_PX = 230

/**
 * Rótulos HTML presos às âncoras das camadas, pela projeção das âncoras na tela (D-05).
 * Só escreve `transform`, `opacity` e o lado do texto (nada que mude o layout), nunca lê layout, e só quando
 * o valor muda: rótulo escondido não é tocado a cada quadro.
 * @param {{ ancoras: Record<string, import('three').Object3D>, elementos: Record<string, HTMLElement>, camera: import('three').Camera }} partes
 */
export function criarRotulos({ ancoras, elementos, camera }) {
  const ponto = new Vector3()
  const escritos = Object.fromEntries(
    Object.keys(elementos).map((nome) => [nome, { opacidade: null, transform: null, lado: null }]),
  )
  let largura = window.innerWidth
  let altura = window.innerHeight

  function opacidadeDoRotulo(nome, peso, progressos) {
    const passo = (progressos[nome] - PROGRESSO_MINIMO_PARA_ROTULO) / (1 - PROGRESSO_MINIMO_PARA_ROTULO)
    return peso * Math.min(Math.max(passo, 0), 1)
  }

  function escrever(nome, elemento, { opacidade, transform, lado }) {
    const anterior = escritos[nome]
    if (opacidade !== anterior.opacidade) {
      elemento.style.opacity = opacidade
      elemento.style.visibility = opacidade === '0.000' ? 'hidden' : 'visible'
      anterior.opacidade = opacidade
    }
    if (transform !== null && transform !== anterior.transform) {
      elemento.style.transform = transform
      anterior.transform = transform
    }
    if (lado !== null && lado !== anterior.lado) {
      elemento.dataset.lado = lado
      anterior.lado = lado
    }
  }

  /**
   * @param {number} peso 0 … 1 (campo `rotulos` da pose)
   * @param {Record<string, number>} progressos progresso de cada camada na cascata
   */
  function atualizar(peso, progressos) {
    for (const [nome, elemento] of Object.entries(elementos)) {
      ancoras[nome].getWorldPosition(ponto).project(camera)
      const naTela = ponto.z < 1 && Math.abs(ponto.x) < MARGEM_DA_TELA && Math.abs(ponto.y) < MARGEM_DA_TELA
      const opacidade = (naTela ? opacidadeDoRotulo(nome, peso, progressos) : 0).toFixed(3)
      if (opacidade === '0.000') {
        escrever(nome, elemento, { opacidade, transform: null, lado: null })
        continue
      }
      const x = ((ponto.x + 1) / 2) * largura
      const y = ((1 - ponto.y) / 2) * altura
      escrever(nome, elemento, {
        opacidade,
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
        lado: x + ESPACO_DO_ROTULO_PX > largura ? 'esquerda' : 'direita',
      })
    }
  }

  return {
    atualizar,
    /** Chamar quando a janela muda de tamanho (o tamanho é lido uma vez, não a cada quadro). */
    redimensionar() {
      largura = window.innerWidth
      altura = window.innerHeight
    },
  }
}
