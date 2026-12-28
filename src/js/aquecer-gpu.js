/** Sem resposta neste prazo, a página segue e abre o contexto por conta própria. */
const PRAZO_MS = 3000

/**
 * Acorda a placa de vídeo num trabalhador. O primeiro contexto WebGL do navegador pode levar meio segundo, e na
 * thread principal isso trava a página; os seguintes levam poucos milissegundos. Nunca falha: sem suporte, só não ajuda.
 * @param {() => Worker} [criarTrabalhador]
 * @param {number} [prazoMs]
 */
export async function aquecerGpu(
  criarTrabalhador = () => new Worker(new URL('./aquecer-gpu.trabalhador.js', import.meta.url), { type: 'module' }),
  prazoMs = PRAZO_MS,
) {
  let trabalhador
  try {
    trabalhador = criarTrabalhador()
  } catch {
    return
  }
  await new Promise((resolver) => {
    trabalhador.onmessage = resolver
    trabalhador.onerror = resolver
    setTimeout(resolver, prazoMs)
  })
  trabalhador.terminate()
}
