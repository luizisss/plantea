/** Radianos de giro por pixel arrastado. */
const RAD_POR_PX = 0.008

/**
 * Arrasto sobre uma superfície que gira a palmilha (D-06). O toque só gira na horizontal: a superfície precisa
 * de `touch-action: pan-y`, então um arrasto vertical é do navegador (rola a página, e o gesto recebe `pointercancel`).
 * O mouse gira na horizontal e inclina na vertical.
 * @param {HTMLElement} superficie
 * @param {(giro: { giroX: number, giroY: number }) => void} aoGirar variação, em rad, desde o último evento:
 *   `giroY` em volta do eixo vertical, `giroX` a inclinação
 * @returns {{ destruir: () => void }}
 */
export function ligarGestoDeGiro(superficie, aoGirar) {
  let arrasto = null

  const aoComecar = (evento) => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return
    arrasto = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, ehMouse: evento.pointerType === 'mouse' }
    if (arrasto.ehMouse) superficie.setPointerCapture(evento.pointerId)
  }
  const aoMover = (evento) => {
    if (arrasto?.id !== evento.pointerId) return
    const deltaX = evento.clientX - arrasto.x
    const deltaY = evento.clientY - arrasto.y
    arrasto.x = evento.clientX
    arrasto.y = evento.clientY
    aoGirar({ giroY: deltaX * RAD_POR_PX, giroX: arrasto.ehMouse ? deltaY * RAD_POR_PX : 0 })
  }
  const aoTerminar = (evento) => {
    if (arrasto?.id === evento.pointerId) arrasto = null
  }

  superficie.addEventListener('pointerdown', aoComecar)
  superficie.addEventListener('pointermove', aoMover)
  superficie.addEventListener('pointerup', aoTerminar)
  superficie.addEventListener('pointercancel', aoTerminar)
  return {
    destruir() {
      superficie.removeEventListener('pointerdown', aoComecar)
      superficie.removeEventListener('pointermove', aoMover)
      superficie.removeEventListener('pointerup', aoTerminar)
      superficie.removeEventListener('pointercancel', aoTerminar)
    },
  }
}
