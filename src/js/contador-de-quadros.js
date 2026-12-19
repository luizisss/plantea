/** Intervalo entre atualizações do número na tela. */
const JANELA_MS = 500

/**
 * Contador de quadros para olhar a fluidez no aparelho real (`?quadros` na URL): quadros por segundo da página
 * e da cena (quadros que a experiência de fato desenhou) e a densidade de pixels.
 * @param {{ estado: () => { quadrosDesenhados: number, densidade: number } }} experiencia
 * @returns {{ destruir: () => void }}
 */
export function ligarContadorDeQuadros(experiencia) {
  const saida = document.createElement('output')
  saida.className = 'contador-de-quadros'
  saida.setAttribute('aria-hidden', 'true')
  document.body.append(saida)

  let quadrosDaPagina = 0
  let quadrosDaCenaNoInicio = experiencia.estado().quadrosDesenhados
  let inicioDaJanela = performance.now()
  let ativo = true

  function contar(agora) {
    if (!ativo) return
    quadrosDaPagina += 1
    const decorrido = agora - inicioDaJanela
    if (decorrido >= JANELA_MS) {
      const { quadrosDesenhados, densidade } = experiencia.estado()
      const porSegundo = (quadros) => Math.round((quadros * 1000) / decorrido)
      saida.textContent = `${porSegundo(quadrosDaPagina)} fps · cena ${porSegundo(quadrosDesenhados - quadrosDaCenaNoInicio)} · dens. ${densidade.toFixed(2)}`
      quadrosDaPagina = 0
      quadrosDaCenaNoInicio = quadrosDesenhados
      inicioDaJanela = agora
    }
    requestAnimationFrame(contar)
  }
  requestAnimationFrame(contar)

  return {
    destruir() {
      ativo = false
      saida.remove()
    },
  }
}
