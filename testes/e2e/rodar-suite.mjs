// `npm test`: roda toda a suíte de ponta a ponta, um navegador por vez (Chromium, Firefox e WebKit).
// Os arquivos de teste constroem e servem o mesmo dist/, por isso rodam um de cada vez (`--test-concurrency=1`).
import { spawnSync } from 'node:child_process'
import { NAVEGADORES } from './ambiente.mjs'

const ARQUIVOS_DE_TESTE = [
  'testes/e2e/pagina.test.mjs',
  'testes/e2e/formulario.test.mjs',
  'testes/e2e/paginas-secundarias.test.mjs',
  'testes/e2e/fluxo-e-links.test.mjs',
  'testes/e2e/visualizador.test.mjs',
]

function rodarNoNavegador(navegador) {
  console.log(`\n=== ${navegador} ===`)
  const { status } = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...ARQUIVOS_DE_TESTE], {
    stdio: 'inherit',
    env: { ...process.env, NAVEGADOR: navegador },
  })
  return status === 0
}

const reprovados = NAVEGADORES.filter((navegador) => !rodarNoNavegador(navegador))
console.log(reprovados.length ? `\nReprovou em: ${reprovados.join(', ')}` : `\nAprovou em: ${NAVEGADORES.join(', ')}`)
process.exit(reprovados.length ? 1 : 0)
