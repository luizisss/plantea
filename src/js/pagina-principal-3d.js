// Pedaço da página principal que só existe com 3D: a experiência, a rolagem suave e os efeitos de texto.
// Carregado por `import()` depois do `load` (carregamento-do-3d.js); o CSS do modo com 3D vem junto.
import '../estilos/com-3d.css'
import { ROTEIRO_DA_PAGINA } from '../3d/cena/roteiro.js'
import { cederAPagina } from '../3d/cena/ceder.js'
import { USOS } from '../3d/cena/escolhas.js'
import { ligarContadorDeQuadros } from './contador-de-quadros.js'
import { iniciarExperiencia3d } from './experiencia-3d.js'
import { partesDaCena, prepararPaginaDaHistoria } from './pagina-da-historia.js'
import { motivoParaComecarLeve } from './suporte-3d.js'

/** Atraso por volta do laço com `?lento`: leva a cena bem abaixo de 58 fps em qualquer máquina. */
const ATRASO_DO_LENTO_MS = 40
const URL_DO_MODELO = `${import.meta.env.BASE_URL}modelos/palmilha.glb`
const URL_DO_AMBIENTE = `${import.meta.env.BASE_URL}modelos/ambiente.bin`

/**
 * Cores da cena na direção E: pontos lilás que esquentam para coral junto da linha, com brilho aditivo sobre o
 * roxo; recorte lilás para a cobertura branca e a base cinza não sumirem no fundo escuro; sombra tingida de roxo
 * no fundo claro; zonas do mapa de apoio em coral.
 * @type {import('./experiencia-3d.js').Aparencia}
 */
const APARENCIA_DIRECAO_E = Object.freeze({
  escaneamento: Object.freeze({ pontos: '#c9bee0', pontosQuentes: '#ff6a3d', linha: '#ff6a3d', mistura: 'aditiva' }),
  recorte: Object.freeze({ cor: '#d9ccf5', intensidade: 2.6 }),
  sombra: Object.freeze({ cor: '#2a1650', opacidade: 0.55 }),
  zonas: Object.freeze({ arco: '#ff6a3d', calcanhar: '#ff6a3d', antepe: '#ff6a3d' }),
})

/**
 * Os rótulos das camadas são `position: fixed` e as paradas da seção (etapas) mudam opacidade e transform, o que
 * os esconderia ou os prenderia à etapa. Com a experiência no ar, a lista sai da etapa e vai para a seção.
 */
function soltarRotulosDasEtapas() {
  const lista = document.querySelector('.rotulos')
  lista?.closest('[data-cena]').querySelector(':scope > .miolo').append(lista)
}

/**
 * @param {{ personalizacao: { usoAtual: () => string } | null }} partes
 */
export async function iniciarPaginaPrincipal3d({ personalizacao }) {
  const parametros = new URLSearchParams(location.search)
  const emTeste = parametros.has('teste')
  await cederAPagina()
  const preferencias = prepararPaginaDaHistoria()
  const mapaDeApoio = preferencias.etapas['mapa-de-apoio']
  await cederAPagina()

  const experiencia = await iniciarExperiencia3d({
    ...partesDaCena(preferencias),
    urlModelo: URL_DO_MODELO,
    urlAmbiente: URL_DO_AMBIENTE,
    aparencia: APARENCIA_DIRECAO_E,
    roteiro: ROTEIRO_DA_PAGINA,
    superficieDoGesto: document.querySelector('[data-gesto-de-giro]'),
    escolhas: () => ({ uso: personalizacao?.usoAtual() ?? USOS.diaADia, zona: mapaDeApoio?.ativa() ?? null }),
    comecarLeve: motivoParaComecarLeve() !== null,
    // Só em teste: ?quadros-minimos força (ou evita) os degraus do modo leve em qualquer máquina.
    ...(emTeste && parametros.has('quadros-minimos') ? { quadrosMinimos: Number(parametros.get('quadros-minimos')) } : {}),
    // Só em teste: ?lento trava cada volta do laço, para provar que o medidor de quadros reprova (D-14).
    ...(emTeste && parametros.has('lento') ? { atrasoArtificialMs: ATRASO_DO_LENTO_MS } : {}),
    // ?nitido: capturas na densidade cheia mesmo numa GPU fraca (para avaliar luz e material).
    ...(parametros.has('nitido') ? { densidadeMinima: window.devicePixelRatio } : {}),
  })
  soltarRotulosDasEtapas()
  if (parametros.has('quadros')) ligarContadorDeQuadros(experiencia)
  return { preferencias, experiencia }
}
