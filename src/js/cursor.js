/**
 * Posição do cursor na janela, de −1 a 1 em cada eixo (y positivo para cima).
 * O valor é o alvo; quem anima aplica a inércia.
 */
export function acompanharCursor() {
  const alvo = { x: 0, y: 0 }
  const aoMover = (evento) => {
    alvo.x = (evento.clientX / window.innerWidth) * 2 - 1
    alvo.y = 1 - (evento.clientY / window.innerHeight) * 2
  }
  const aoSair = () => {
    alvo.x = 0
    alvo.y = 0
  }
  window.addEventListener('pointermove', aoMover, { passive: true })
  document.documentElement.addEventListener('pointerleave', aoSair)
  return {
    alvo: () => alvo,
    destruir() {
      window.removeEventListener('pointermove', aoMover)
      document.documentElement.removeEventListener('pointerleave', aoSair)
    },
  }
}
