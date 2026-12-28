// Experiência 3D com o visual da direção E ("Força acolhedora"): liga as peças de src/ a esta página.
// O 3D fica em qualquer máquina: abaixo de 40 fps entra o modo leve (D-08), nunca o modo sem 3D.
import './experiencia-design.css'
import { iniciarExperiencia3d } from '../src/js/experiencia-3d.js'
import { partesDaCena, prepararPaginaDaHistoria } from '../src/js/pagina-da-historia.js'
import { motivoParaComecarLeve, motivoParaFicarSem3d } from '../src/js/suporte-3d.js'

const URL_DO_MODELO = `${import.meta.env.BASE_URL}modelos/palmilha.glb`
const URL_DO_AMBIENTE = `${import.meta.env.BASE_URL}modelos/ambiente.bin`
const parametros = new URLSearchParams(location.search)
const emTeste = parametros.has('teste')
const raiz = document.documentElement

/**
 * Cores da cena na direção E: pontos lilás que esquentam para coral junto da linha, com brilho aditivo
 * sobre o roxo; recorte lilás para a cobertura branca e a base cinza não sumirem no fundo escuro;
 * sombra tingida de roxo no fundo claro.
 * @type {import('../src/js/experiencia-3d.js').Aparencia}
 */
const APARENCIA_DIRECAO_E = Object.freeze({
  escaneamento: Object.freeze({ pontos: '#c9bee0', pontosQuentes: '#ff6a3d', linha: '#ff6a3d', mistura: 'aditiva' }),
  recorte: Object.freeze({ cor: '#d9ccf5', intensidade: 2.6 }),
  sombra: Object.freeze({ cor: '#2a1650', opacidade: 0.55 }),
})

const preferencias = prepararPaginaDaHistoria()

let experiencia = null

async function iniciar3d() {
  const motivo = motivoParaFicarSem3d()
  if (motivo) {
    raiz.classList.add('sem-3d')
    return { motivo }
  }
  try {
    experiencia = await iniciarExperiencia3d({
      ...partesDaCena(preferencias),
      urlModelo: URL_DO_MODELO,
      urlAmbiente: URL_DO_AMBIENTE,
      aparencia: APARENCIA_DIRECAO_E,
      comecarLeve: motivoParaComecarLeve() !== null,
      // Só em teste: ?quadros-minimos força (ou evita) os degraus do modo leve em qualquer máquina.
      ...(emTeste && parametros.has('quadros-minimos') ? { quadrosMinimos: Number(parametros.get('quadros-minimos')) } : {}),
      // ?nitido: capturas na densidade cheia mesmo numa GPU fraca (para avaliar luz e material).
      ...(parametros.has('nitido') ? { densidadeMinima: window.devicePixelRatio } : {}),
    })
    return { motivo: null }
  } catch (erro) {
    raiz.classList.add('sem-3d')
    console.warn('3D desligado:', erro)
    return { motivo: 'falha' }
  }
}

const pronto = iniciar3d()

// Gancho para o teste automatizado; só existe com ?teste na URL.
if (emTeste) {
  window.__plantea = {
    pronto,
    lenisAtivo: preferencias.rolagem.lenisAtivo,
    movimentoReduzido: preferencias.movimentoReduzido,
    rolarPara: preferencias.rolagem.rolarPara,
    estado: () => experiencia?.estado() ?? null,
  }
}
