import { CompressedCubeTexture, HalfFloatType, LinearMipmapLinearFilter, LinearSRGBColorSpace, RGBAFormat } from 'three'

/**
 * Ambiente de luz de estúdio já filtrado (PMREM), gerado por `npm run ambiente` e lido pronto: gerar na hora
 * travava a página por cerca de 400 ms.
 *
 * Formato do arquivo: meio-floats RGBA, nível a nível (do maior para o menor), seis faces por nível.
 */

const FACES = 6
const CANAIS = 4
/** Lado de cada nível do cubo filtrado do three.js (PMREMGenerator), do espelho (rugosidade 0) ao fosco (1). */
export const LADOS_DO_PMREM = Object.freeze([256, 128, 64, 32, 16, 8])
/** shortcut: só estes níveis vão no arquivo (servem de rugosidade 0,37 para cima; o menor material tem 0,58). Um material mais polido pede os níveis maiores aqui. */
export const LADOS_NO_ARQUIVO = Object.freeze([32, 16, 8])

/** Repete os texels do nível `origem` para preencher um nível maior. */
function ampliar(dados, origem, destino) {
  const razao = destino / origem
  const pixels = new Uint32Array(dados.buffer, dados.byteOffset, dados.length / 2)
  const saida = new Uint32Array(destino * destino * 2)
  for (let y = 0; y < destino; y++) {
    const linha = Math.floor(y / razao) * origem
    for (let x = 0; x < destino; x++) {
      const de = (linha + Math.floor(x / razao)) * 2
      const para = (y * destino + x) * 2
      saida[para] = pixels[de]
      saida[para + 1] = pixels[de + 1]
    }
  }
  return new Uint16Array(saida.buffer)
}

/**
 * @param {ArrayBuffer} arquivo conteúdo de `ambiente.bin`
 * @returns {CompressedCubeTexture} textura pronta para `scene.environment`
 */
export function montarAmbiente(arquivo) {
  const esperado = LADOS_NO_ARQUIVO.reduce((soma, lado) => soma + lado * lado * CANAIS * FACES, 0) * Uint16Array.BYTES_PER_ELEMENT
  if (arquivo.byteLength !== esperado) throw new Error(`Ambiente de luz fora do contrato: ${arquivo.byteLength} bytes, esperados ${esperado}`)

  const [maiorNoArquivo] = LADOS_NO_ARQUIVO
  const faces = Array.from({ length: FACES }, () => ({ width: LADOS_DO_PMREM[0], height: LADOS_DO_PMREM[0], mipmaps: [] }))
  let posicao = 0
  for (const lado of LADOS_NO_ARQUIVO) {
    const tamanho = lado * lado * CANAIS
    for (const face of faces) {
      face.mipmaps.push({ width: lado, height: lado, data: new Uint16Array(arquivo, posicao, tamanho) })
      posicao += tamanho * Uint16Array.BYTES_PER_ELEMENT
    }
  }
  for (const face of faces) {
    const [{ data }] = face.mipmaps
    const maiores = LADOS_DO_PMREM.filter((lado) => lado > maiorNoArquivo)
    face.mipmaps.unshift(...maiores.map((lado) => ({ width: lado, height: lado, data: ampliar(data, maiorNoArquivo, lado) })))
  }

  // "Compressed" é só o recipiente do three.js que aceita um PMREM com os níveis prontos; os dados não são comprimidos.
  const textura = new CompressedCubeTexture(faces, RGBAFormat, HalfFloatType)
  textura.colorSpace = LinearSRGBColorSpace
  textura.minFilter = LinearMipmapLinearFilter
  textura.isPMREMTexture = true
  textura.needsUpdate = true
  return textura
}

/** @param {string} url */
export async function carregarAmbiente(url) {
  const resposta = await fetch(url)
  if (!resposta.ok) throw new Error(`Ambiente de luz não carregou (${resposta.status}): ${url}`)
  return montarAmbiente(await resposta.arrayBuffer())
}
