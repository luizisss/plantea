import { aquecerGpu } from './aquecer-gpu.js'
import { motivoParaFicarSem3d } from './suporte-3d.js'

/** Prazo para a tarefa ociosa rodar mesmo com o navegador ocupado, e folga do recuo para `setTimeout`. */
const PRAZO_OCIOSO_MS = 2000
const FOLGA_DO_RECUO_MS = 200

/** Resolve quando a página terminou de carregar (`load`) e o navegador está ocioso (D-07). */
function aposOLoadEmTempoOcioso() {
  return new Promise((resolver) => {
    const agendar = () => {
      if ('requestIdleCallback' in window) requestIdleCallback(resolver, { timeout: PRAZO_OCIOSO_MS })
      else setTimeout(resolver, FOLGA_DO_RECUO_MS)
    }
    if (document.readyState === 'complete') agendar()
    else window.addEventListener('load', agendar, { once: true })
  })
}

/**
 * Carrega a experiência 3D depois do `load`, em tempo ocioso, num pedaço à parte (`import()` dinâmico): a página
 * inteira já funciona sem ele (D-07). Sem WebGL, ou se o pedaço ou o modelo falharem, a página fica no modo sem 3D
 * (`sem-3d` no `<html>`) com os renders (D-08, itens 1 e 2).
 * @param {{ personalizacao: { usoAtual: () => string } | null }} partes o que a experiência lê da página
 * @returns {Promise<{ motivo: 'sem-webgl'|'falha'|null, preferencias?: object, experiencia?: object }>}
 */
export async function carregarExperiencia3d(partes) {
  await aposOLoadEmTempoOcioso()
  await aquecerGpu()
  const raiz = document.documentElement
  const motivo = motivoParaFicarSem3d()
  if (motivo) {
    raiz.classList.add('sem-3d')
    return { motivo }
  }
  try {
    const { iniciarPaginaPrincipal3d } = await import('./pagina-principal-3d.js')
    return { motivo: null, ...(await iniciarPaginaPrincipal3d(partes)) }
  } catch (erro) {
    raiz.classList.add('sem-3d')
    console.warn('3D desligado:', erro)
    return { motivo: 'falha' }
  }
}
