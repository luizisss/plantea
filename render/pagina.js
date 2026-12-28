// Página interna de render (D-10): fora das entradas do build, só o `npm run renders` a abre.
// Monta a mesma cena da experiência 3D (palco, luzes, relevo, encenação) com o mesmo GLB e fotografa poses fixas.
import { Box3 } from 'three'
import { carregarPalmilha, NOMES_CAMADAS } from '../src/3d/modelo/carregar.js'
import { carregarAmbiente } from '../src/3d/cena/ambiente.js'
import { criarEncenacao } from '../src/3d/cena/encenacao.js'
import { criarIluminacao } from '../src/3d/cena/iluminacao.js'
import { criarPalco } from '../src/3d/cena/palco.js'
import { criarRealceDeRelevo } from '../src/3d/cena/relevo.js'
import { CENAS, POSE_DO_COMPARTILHAMENTO } from './poses.js'
import { prepararZonas } from './zonas.js'
import './pagina.css'

/** Luz de recorte da direção E (a mesma de amostras/experiencia-design.js). */
const RECORTE_DIRECAO_E = Object.freeze({ cor: '#d9ccf5', intensidade: 2.6 })
/** Fotografia parada: sem cursor, sem giro do visitante, sem tempo. */
const PARADA = Object.freeze({ cursorX: 0, cursorY: 0, giroX: 0, giroY: 0, tempo: 0 })

const canvas = document.querySelector('canvas')
const palco = criarPalco(canvas, { densidade: 1 })
palco.definirAmbiente(await carregarAmbiente(`${import.meta.env.BASE_URL}modelos/ambiente.bin`))
const palmilha = await carregarPalmilha(`${import.meta.env.BASE_URL}modelos/palmilha.glb`)
palco.cena.add(palmilha.grupo)

const caixa = new Box3().setFromObject(palmilha.grupo)
const iluminacao = criarIluminacao(palco.cena, RECORTE_DIRECAO_E)
const relevoDaEspuma = criarRealceDeRelevo(palmilha.camadas.amortecimento.material)
const encenacao = criarEncenacao({ palmilha, camera: palco.camera })
const acenderZonas = prepararZonas(palmilha.camadas.cobertura.material, caixa)

function mostrarCamadas(visiveis = NOMES_CAMADAS) {
  for (const nome of NOMES_CAMADAS) palmilha.camadas[nome].visible = visiveis.includes(nome)
}

function desenhar(pose, { largura, altura }) {
  palco.renderizador.setSize(largura, altura, false)
  palco.camera.aspect = largura / altura
  palco.camera.updateProjectionMatrix()
  const { orientacao } = encenacao.aplicar(pose, PARADA)
  iluminacao.aplicar(pose.rasante, orientacao)
  relevoDaEspuma.aplicar(pose.rasante)
  palco.desenhar()
}

/**
 * Fotografa uma cena da lista e devolve o PNG (com fundo transparente) em base64.
 * @param {{ nome: string, largura: number, altura: number }} pedido
 */
function fotografar({ nome, largura, altura }) {
  const cena = CENAS[nome]
  if (!cena) throw new Error(`Cena de render desconhecida: ${nome}`)
  mostrarCamadas(cena.camadas)
  acenderZonas(cena.zonas === true)
  desenhar(cena.pose, { largura, altura })
  // Lido na mesma tarefa em que foi desenhado: o canvas não guarda o quadro depois.
  return canvas.toDataURL('image/png').split(',')[1]
}

/** Monta a imagem de compartilhamento na tela 1200×630 (palmilha em resolução dupla); o script a fotografa. */
async function prepararCompartilhamento({ largura, altura }) {
  await document.fonts.ready
  document.body.classList.add('compartilhamento-ativo')
  document.querySelector('.compartilhamento').hidden = false
  mostrarCamadas()
  acenderZonas(false)
  desenhar(POSE_DO_COMPARTILHAMENTO, { largura: largura * 2, altura: altura * 2 })
}

window.__render = { fotografar, prepararCompartilhamento }
document.documentElement.dataset.pronto = 'sim'
