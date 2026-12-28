// Monta o protótipo da experiência 3D: só liga as peças de src/ à marcação desta página.
import './experiencia.css'
import { iniciarExperiencia3d } from '../src/js/experiencia-3d.js'
import { partesDaCena, prepararPaginaDaHistoria } from '../src/js/pagina-da-historia.js'
import { motivoParaComecarLeve, motivoParaFicarSem3d } from '../src/js/suporte-3d.js'

const URL_DO_MODELO = `${import.meta.env.BASE_URL}modelos/palmilha.glb`
const URL_DO_AMBIENTE = `${import.meta.env.BASE_URL}modelos/ambiente.bin`
const parametros = new URLSearchParams(location.search)
const raiz = document.documentElement
const preferencias = prepararPaginaDaHistoria()

async function iniciar3d() {
  const motivo = motivoParaFicarSem3d()
  if (motivo) {
    raiz.classList.add('sem-3d')
    return { motivo, experiencia: null }
  }
  try {
    const experiencia = await iniciarExperiencia3d({
      ...partesDaCena(preferencias),
      urlModelo: URL_DO_MODELO,
      urlAmbiente: URL_DO_AMBIENTE,
      comecarLeve: motivoParaComecarLeve() !== null,
      // Só em teste: ?quadros-minimos força (ou evita) os degraus do modo leve em qualquer máquina.
      ...(parametros.has('teste') && parametros.has('quadros-minimos') ? { quadrosMinimos: Number(parametros.get('quadros-minimos')) } : {}),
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
    lenisAtivo: preferencias.rolagem.lenisAtivo,
    movimentoReduzido: preferencias.movimentoReduzido,
    rolarPara: preferencias.rolagem.rolarPara,
    estado: () => experienciaPronta?.estado() ?? null,
  }
}
