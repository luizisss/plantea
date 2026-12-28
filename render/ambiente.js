// Gera o ambiente de luz de estúdio que a página lê pronto (`npm run ambiente`); nunca entra no build.
import { PMREMGenerator, WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { LADOS_DO_PMREM, LADOS_NO_ARQUIVO } from '../src/3d/cena/ambiente.js'

const DESFOQUE_RAD = 0.04
/** O three.js espelha em X os cubos que não são alvo de render; aqui a face ±X troca de lugar e cada linha se inverte. */
const FACE_ESPELHADA = [1, 0, 2, 3, 4, 5]

function espelharLinhas(dados, lado) {
  const saida = new Uint16Array(dados.length)
  for (let i = 0; i < lado * lado; i++) {
    const espelho = i - (i % lado) + (lado - 1 - (i % lado))
    saida.set(dados.subarray(espelho * 4, espelho * 4 + 4), i * 4)
  }
  return saida
}

/** @returns {string} o arquivo em base64 */
export function gerarAmbiente() {
  const renderizador = new WebGLRenderer()
  const gl = renderizador.getContext()
  const alvo = new PMREMGenerator(renderizador).fromScene(new RoomEnvironment(), DESFOQUE_RAD)
  const lados = alvo.texture.mipmaps.map(({ width }) => width)
  if (String(lados) !== String(LADOS_DO_PMREM)) throw new Error(`O PMREM do three.js mudou de formato: ${lados}`)

  const textura = renderizador.properties.get(alvo.texture).__webglTexture
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
  const partes = []
  for (const lado of LADOS_NO_ARQUIVO) {
    for (const face of FACE_ESPELHADA) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, textura, LADOS_DO_PMREM.indexOf(lado))
      const dados = new Uint16Array(lado * lado * 4)
      gl.readPixels(0, 0, lado, lado, gl.RGBA, gl.HALF_FLOAT, dados)
      if (gl.getError() !== gl.NO_ERROR) throw new Error(`Falha ao ler o nível de ${lado} px`)
      partes.push(new Uint8Array(espelharLinhas(dados, lado).buffer))
    }
  }
  return btoa(partes.map((parte) => Array.from(parte, (byte) => String.fromCharCode(byte)).join('')).join(''))
}
