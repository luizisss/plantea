import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

/** Lenis só onde há mouse de verdade (D-18): no toque, a rolagem é a nativa do aparelho. */
export const CONSULTA_PONTEIRO_FINO = '(hover: hover) and (pointer: fine)'

/**
 * Uma só fonte de rolagem e um só relógio: ScrollTrigger sobre a rolagem da página, Lenis (quando
 * ativo) ligado ao relógio do GSAP (D-18).
 * @param {{ suave: boolean }} opcoes `suave` liga o Lenis
 */
export function iniciarRolagem({ suave }) {
  ScrollTrigger.config({ ignoreMobileResize: true })
  if (!suave) {
    return {
      lenisAtivo: false,
      rolarPara(y) {
        // Um salto, não uma rolagem animada: a página tem `scroll-behavior: smooth` para os links de âncora.
        window.scrollTo({ top: y, left: 0, behavior: 'instant' })
        ScrollTrigger.update()
      },
    }
  }

  const lenis = new Lenis({ autoRaf: false, anchors: true })
  lenis.on('scroll', ScrollTrigger.update)
  // O layout muda sem o navegador avisar (as seções presas ganham altura quando o 3D entra): o Lenis mede de novo.
  ScrollTrigger.addEventListener('refresh', () => lenis.resize())
  const avancarLenis = (tempo) => lenis.raf(tempo * 1000)
  gsap.ticker.add(avancarLenis)
  gsap.ticker.lagSmoothing(0)

  return {
    lenisAtivo: true,
    rolarPara(y) {
      lenis.scrollTo(y, { immediate: true, force: true })
      ScrollTrigger.update()
    },
  }
}

export { gsap, ScrollTrigger }
