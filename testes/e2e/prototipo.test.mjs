// Protótipo do movimento (amostras/experiencia.html), visual neutro.
import { describe } from 'node:test'
import { AMOSTRAS } from './ambiente.mjs'
import { prepararAmostra, testarExperiencia } from './casos-da-experiencia.mjs'

describe('protótipo da experiência 3D', () => {
  testarExperiencia(prepararAmostra(AMOSTRAS.prototipo))
})
