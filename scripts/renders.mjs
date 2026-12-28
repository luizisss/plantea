// `npm run renders` (D-10): abre a página interna de render no Chrome (Playwright), fotografa a palmilha do mesmo
// GLB do site e grava em public/renders/ os WebP nas larguras do srcset e a imagem de compartilhamento.
// Falha com código ≠ 0 se um render sair vazio, se algum arquivo esperado não existir ou se um WebP de 1200 px passar do orçamento.
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { abrirChrome, subirServidor } from '../testes/e2e/ambiente.mjs'
import {
  arquivosFaltantes,
  IMAGEM_DE_COMPARTILHAMENTO,
  LARGURA_ORIGINAL,
  LARGURAS_WEBP,
  nomeDoWebp,
  RENDERS,
  TAMANHO_MAXIMO_1200_BYTES,
} from './renders-lista.mjs'

const PASTA = new URL('../public/renders/', import.meta.url)
const caminhoDe = (arquivo) => fileURLToPath(new URL(arquivo, PASTA))

/** Qualidades WebP tentadas, da melhor à mais econômica, até o de 1200 px caber no orçamento. */
const QUALIDADES_WEBP = Object.freeze([88, 82, 76, 70, 64, 58, 52, 46, 40])
const QUALIDADE_DO_JPEG = 90
const QUALIDADE_DO_ALFA = 85

const maiorLargura = LARGURAS_WEBP[LARGURAS_WEBP.length - 1]
const webp = (imagem, largura, quality) =>
  imagem.clone().resize({ width: largura }).webp({ quality, alphaQuality: QUALIDADE_DO_ALFA, effort: 6, smartSubsample: true })

/** A maior qualidade cujo WebP da maior largura cabe no orçamento. */
async function escolherQualidade(imagem, nome) {
  for (const qualidade of QUALIDADES_WEBP) {
    const { length } = await webp(imagem, maiorLargura, qualidade).toBuffer()
    if (length <= TAMANHO_MAXIMO_1200_BYTES) return qualidade
  }
  throw new Error(`${nome}: nem a menor qualidade (${QUALIDADES_WEBP.at(-1)}) deixa o WebP de ${maiorLargura} px em ${TAMANHO_MAXIMO_1200_BYTES} bytes`)
}

async function gravarWebps(png, nome) {
  const imagem = sharp(png)
  const { channels } = await imagem.stats()
  if (channels.at(-1).max === 0) throw new Error(`${nome}: o render saiu vazio (a palmilha não apareceu)`)
  const qualidade = await escolherQualidade(imagem, nome)
  for (const largura of LARGURAS_WEBP) {
    await webp(imagem, largura, qualidade).toFile(caminhoDe(nomeDoWebp(nome, largura)))
  }
  return qualidade
}

async function fotografarTudo(pagina) {
  for (const { nome, altura } of RENDERS) {
    const base64 = await pagina.evaluate((pedido) => window.__render.fotografar(pedido), { nome, largura: LARGURA_ORIGINAL, altura })
    const qualidade = await gravarWebps(Buffer.from(base64, 'base64'), nome)
    console.log(`${nome}: WebP qualidade ${qualidade}`)
  }
}

async function fotografarCompartilhamento(pagina) {
  const { largura, altura, arquivo } = IMAGEM_DE_COMPARTILHAMENTO
  await pagina.setViewportSize({ width: largura, height: altura })
  await pagina.evaluate((pedido) => window.__render.prepararCompartilhamento(pedido), { largura, altura })
  const jpeg = await pagina.screenshot({ type: 'jpeg', quality: QUALIDADE_DO_JPEG })
  await writeFile(caminhoDe(arquivo), jpeg)
  console.log(`${arquivo}: ${largura}x${altura}`)
}

async function conferirArquivos() {
  const faltantes = arquivosFaltantes(await readdir(PASTA))
  if (faltantes.length > 0) throw new Error(`Faltam em public/renders/: ${faltantes.join(', ')}`)
  for (const { nome } of RENDERS) {
    const { size } = await stat(caminhoDe(nomeDoWebp(nome, maiorLargura)))
    if (size > TAMANHO_MAXIMO_1200_BYTES) throw new Error(`${nomeDoWebp(nome, maiorLargura)} tem ${size} bytes (máximo ${TAMANHO_MAXIMO_1200_BYTES})`)
  }
}

const servidor = await subirServidor()
const navegador = await abrirChrome()
try {
  await mkdir(fileURLToPath(PASTA), { recursive: true })
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } })
  pagina.on('console', (mensagem) => mensagem.type() === 'error' && console.error('console:', mensagem.text()))
  pagina.on('pageerror', (erro) => console.error('pageerror:', erro.message))
  await pagina.goto(`${servidor.resolvedUrls.local[0]}render/pagina.html`)
  await pagina.waitForSelector('html[data-pronto="sim"]', { state: 'attached', timeout: 60_000 })
  await fotografarTudo(pagina)
  await fotografarCompartilhamento(pagina)
  await conferirArquivos()
  console.log(`Renders prontos em ${fileURLToPath(PASTA)}`)
} catch (erro) {
  console.error(erro)
  process.exitCode = 1
} finally {
  await navegador.close()
  await servidor.close()
}
