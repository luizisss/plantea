// Momentos do roteiro (SDD D-05) conferidos pelos testes e fotografados pelas capturas.
// Frações no meio de cada parada de src/3d/cena/roteiro.js.

/** Fração de cada close dentro da seção das camadas. */
export const CLOSES = Object.freeze({ cobertura: 0.335, logotipo: 0.455, amortecimento: 0.578, base: 0.7 })

/** [nome, seção, fração da seção] */
export const MOMENTOS = Object.freeze([
  ['01-topo', 'topo', 0.5],
  ['02-escaneamento-pontos', 'escaneamento', 0.26],
  ['03-escaneamento-linha', 'escaneamento', 0.5],
  ['04-camadas-abertas', 'camadas', 0.22],
  ['05-close-cobertura', 'camadas', CLOSES.cobertura],
  ['06-close-logotipo', 'camadas', CLOSES.logotipo],
  ['07-close-amortecimento', 'camadas', CLOSES.amortecimento],
  ['08-close-base', 'camadas', CLOSES.base],
  ['09-para-quem', 'para-quem', 0.5],
  ['10-manifesto', 'manifesto', 0.5],
  ['11-chamada', 'chamada', 0.5],
  ['12-rodape', 'rodape', 0.5],
])
