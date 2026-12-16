const PADRAO_MARCADOR = /%([A-Z_]+)%/g

/**
 * Valores de cada marcador do HTML, tirados da configuração do site.
 * @param {{base: string, siteUrl: string, portfolioUrl: string, titulo: string, descricao: string}} site
 * @returns {Record<string, string>}
 */
export function marcadoresDoSite(site) {
  return {
    BASE: site.base,
    SITE_URL: site.siteUrl,
    PORTFOLIO_URL: site.portfolioUrl,
    TITULO: site.titulo,
    DESCRICAO: site.descricao,
  }
}

/**
 * Troca cada `%NOME%` do HTML pelo valor correspondente.
 * Falha com marcador desconhecido para que nenhum `%NOME%` chegue ao dist/.
 * @param {string} html
 * @param {Record<string, string>} valores
 * @returns {string}
 */
export function substituirMarcadores(html, valores) {
  return html.replace(PADRAO_MARCADOR, (marcador, nome) => {
    if (!Object.hasOwn(valores, nome)) {
      throw new Error(`Marcador desconhecido no HTML: ${marcador}`)
    }
    return valores[nome]
  })
}
