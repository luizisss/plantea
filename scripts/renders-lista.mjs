// Lista dos renders da palmilha (D-10): nomes, proporções e arquivos esperados. Puro, para o script e os testes.

/** Larguras (px) de cada WebP, as do srcset da página. */
export const LARGURAS_WEBP = Object.freeze([480, 800, 1200])

/** Largura da fotografia original: o dobro da maior largura publicada, para o redimensionamento suavizar as bordas. */
export const LARGURA_ORIGINAL = LARGURAS_WEBP[LARGURAS_WEBP.length - 1] * 2

/** Limite de tamanho do WebP de maior largura (orçamento de peso da página). */
export const TAMANHO_MAXIMO_1200_BYTES = 150 * 1024

/** Imagem de compartilhamento: arquivo único, 1200×630, com o fundo do tema. */
export const IMAGEM_DE_COMPARTILHAMENTO = Object.freeze({ arquivo: 'og.jpg', largura: 1200, altura: 630 })

/**
 * Cada render, com a proporção que a página usa em width/height. A pose de cada um fica em render/poses.js.
 * `altura` é a da fotografia original (LARGURA_ORIGINAL de largura).
 */
export const RENDERS = Object.freeze([
  { nome: 'topo', altura: 1600 },
  { nome: 'explodida-montada', altura: 1600 },
  { nome: 'explodida-aberta', altura: 1800 },
  { nome: 'camada-base', altura: 1600 },
  { nome: 'camada-amortecimento', altura: 1600 },
  { nome: 'camada-cobertura', altura: 1600 },
  { nome: 'detalhe-arco', altura: 1600 },
  { nome: 'detalhe-calcanhar', altura: 1600 },
  { nome: 'vista-de-cima', altura: 1200 },
  { nome: 'mapa-de-apoio', altura: 1200 },
  { nome: 'uso-dia-a-dia', altura: 1600 },
  { nome: 'uso-corrida', altura: 1600 },
  { nome: 'uso-trabalho', altura: 1600 },
])

/** @param {string} nome @param {number} largura */
export function nomeDoWebp(nome, largura) {
  return `${nome}-${largura}.webp`
}

/** Todos os arquivos que `npm run renders` precisa deixar em public/renders/. */
export function arquivosEsperados() {
  const webps = RENDERS.flatMap(({ nome }) => LARGURAS_WEBP.map((largura) => nomeDoWebp(nome, largura)))
  return [...webps, IMAGEM_DE_COMPARTILHAMENTO.arquivo]
}

/**
 * @param {Iterable<string>} existentes nomes dos arquivos presentes na pasta
 * @returns {string[]} os esperados que não estão lá
 */
export function arquivosFaltantes(existentes) {
  const presentes = new Set(existentes)
  return arquivosEsperados().filter((arquivo) => !presentes.has(arquivo))
}
