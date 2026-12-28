export default {
  base: '/plantea/',
  // O endereço real vem do .env na publicação; este serve só para testes e build local.
  siteUrl: process.env.SITE_URL ?? 'https://plantea.example/plantea/',
  portfolioUrl: 'https://github.com/luizisss',
  titulo: 'Plantea: palmilha sob medida impressa em 3D (projeto de portfólio)',
  descricao: 'Plantea é uma palmilha sob medida fictícia: escaneamento do pé pelo celular, modelagem e impressão 3D. Projeto de portfólio com experiência 3D.',
}
