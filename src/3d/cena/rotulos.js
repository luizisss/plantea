import { Vector3 } from 'three'

/** A camada precisa ter andado este tanto na cascata para o rótulo dela aparecer. */
const PROGRESSO_MINIMO_PARA_ROTULO = 0.55
const MARGEM_DA_TELA = 0.92

/**
 * Rótulos HTML presos às âncoras das camadas, pela projeção das âncoras na tela (D-05).
 * @param {{ ancoras: Record<string, import('three').Object3D>, elementos: Record<string, HTMLElement>, camera: import('three').Camera }} partes
 */
export function criarRotulos({ ancoras, elementos, camera }) {
  const ponto = new Vector3()

  function opacidadeDoRotulo(nome, peso, progressos) {
    const passo = (progressos[nome] - PROGRESSO_MINIMO_PARA_ROTULO) / (1 - PROGRESSO_MINIMO_PARA_ROTULO)
    return peso * Math.min(Math.max(passo, 0), 1)
  }

  /**
   * @param {number} peso 0 … 1 (campo `rotulos` da pose)
   * @param {Record<string, number>} progressos progresso de cada camada na cascata
   */
  function atualizar(peso, progressos) {
    const largura = window.innerWidth
    const altura = window.innerHeight
    for (const [nome, elemento] of Object.entries(elementos)) {
      ancoras[nome].getWorldPosition(ponto).project(camera)
      const naTela = ponto.z < 1 && Math.abs(ponto.x) < MARGEM_DA_TELA && Math.abs(ponto.y) < MARGEM_DA_TELA
      const opacidade = naTela ? opacidadeDoRotulo(nome, peso, progressos) : 0
      elemento.style.opacity = opacidade.toFixed(3)
      elemento.style.visibility = opacidade > 0 ? 'visible' : 'hidden'
      elemento.style.transform = `translate3d(${((ponto.x + 1) / 2) * largura}px, ${((1 - ponto.y) / 2) * altura}px, 0)`
    }
  }

  return { atualizar }
}
