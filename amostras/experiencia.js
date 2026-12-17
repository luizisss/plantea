// Monta o protótipo da experiência 3D: só liga as peças de src/ à marcação desta página.
import './experiencia.css'
import { ETAPAS } from '../src/3d/cena/roteiro.js'
import { acompanharCursor } from '../src/js/cursor.js'
import { acompanharEtapas } from '../src/js/etapas.js'
import { iniciarExperiencia3d } from '../src/js/experiencia-3d.js'
import { acompanharProgresso, marcarSecaoAtual } from '../src/js/navegacao-da-historia.js'
import { CONSULTA_PONTEIRO_FINO, iniciarRolagem } from '../src/js/rolagem.js'
import { motivoParaFicarSem3d } from '../src/js/suporte-3d.js'
import { acenderPalavraPorPalavra } from '../src/js/texto-aceso.js'

const URL_DO_MODELO = `${import.meta.env.BASE_URL}modelos/palmilha.glb`
const parametros = new URLSearchParams(location.search)

const raiz = document.documentElement
raiz.classList.add('js')
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)').matches
raiz.classList.toggle('movimento-reduzido', movimentoReduzido)
const ponteiroFino = matchMedia(CONSULTA_PONTEIRO_FINO).matches

const rolagem = iniciarRolagem({ suave: ponteiroFino && !movimentoReduzido })

for (const secao of document.querySelectorAll('[data-etapas]')) {
  acompanharEtapas(secao, ETAPAS[secao.dataset.cena])
}
for (const paragrafo of document.querySelectorAll('[data-texto-aceso]')) {
  acenderPalavraPorPalavra(paragrafo, { movimentoReduzido })
}
acompanharProgresso(document.querySelector('.progresso__barra'))
marcarSecaoAtual(document.querySelector('.menu'))

async function iniciar3d() {
  const motivo = motivoParaFicarSem3d()
  if (motivo) {
    raiz.classList.add('sem-3d')
    return { motivo, experiencia: null }
  }
  const rotulos = Object.fromEntries(
    [...document.querySelectorAll('.rotulos [data-camada]')].map((elemento) => [elemento.dataset.camada, elemento]),
  )
  try {
    const experiencia = await iniciarExperiencia3d({
      canvas: document.querySelector('.palco'),
      secoes: [...document.querySelectorAll('[data-cena]')],
      rotulos,
      urlModelo: URL_DO_MODELO,
      movimentoReduzido,
      cursor: ponteiroFino && !movimentoReduzido ? acompanharCursor() : null,
      // ?nitido: capturas na densidade cheia mesmo numa GPU fraca (para avaliar luz e material).
      ...(parametros.has('nitido') ? { densidadeMinima: window.devicePixelRatio } : {}),
    })
    return { motivo: null, experiencia }
  } catch (erro) {
    raiz.classList.add('sem-3d')
    console.warn('3D desligado:', erro)
    return { motivo: 'falha', experiencia: null }
  }
}

const pronto = iniciar3d()

// Gancho para o teste automatizado; só existe com ?teste na URL.
if (parametros.has('teste')) {
  let experienciaPronta = null
  window.__plantea = {
    pronto: pronto.then(({ motivo, experiencia }) => {
      experienciaPronta = experiencia
      return { motivo }
    }),
    lenisAtivo: rolagem.lenisAtivo,
    movimentoReduzido,
    rolarPara: rolagem.rolarPara,
    estado: () => experienciaPronta?.estado() ?? null,
  }
}
