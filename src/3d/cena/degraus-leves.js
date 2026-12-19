/**
 * Degraus do modo leve (D-08, item 4), na ordem em que são aplicados. Nenhum desfaz o anterior e nenhum
 * tira o 3D: cada um corta um custo da cena ou da página.
 */
export const DEGRAUS_LEVES = Object.freeze({
  densidadeMinima: 'densidade-minima',
  escaneamentoSimples: 'escaneamento-simples',
  semSombraENemBrilho: 'sem-sombra-e-brilho',
  efeitosLeves: 'efeitos-leves',
})

const ORDEM_DOS_DEGRAUS = Object.freeze(Object.values(DEGRAUS_LEVES))

/**
 * Quais degraus já foram aplicados nesta visita. Puro: quem usa aplica o efeito de cada degrau.
 * Cada degrau sai uma única vez, e a progressão nunca volta atrás.
 * @param {readonly string[]} [ordem] degraus na ordem de aplicação (padrão: todos)
 */
export function criarProgressaoDeDegraus(ordem = ORDEM_DOS_DEGRAUS) {
  let quantidadeAplicada = 0
  return {
    /** @returns {string|null} o degrau a aplicar agora; null quando todos já foram aplicados */
    proximo() {
      if (quantidadeAplicada >= ordem.length) return null
      const degrau = ordem[quantidadeAplicada]
      quantidadeAplicada += 1
      return degrau
    },
    aplicados: () => ordem.slice(0, quantidadeAplicada),
    esgotada: () => quantidadeAplicada >= ordem.length,
  }
}
