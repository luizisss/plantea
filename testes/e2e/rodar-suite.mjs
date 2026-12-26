// `npm test`: roda toda a suíte de ponta a ponta em Chromium, Firefox e WebKit, os três ao mesmo tempo.
// O dist/ é construído uma vez só, aqui. Em cada navegador os arquivos rodam um de cada vez (`--test-concurrency=1`);
// entre navegadores, as portas não colidem (`portaDoNavegador`). A saída de cada um é impressa inteira quando ele termina.
import { spawn } from 'node:child_process'
import { construirSeNecessario, NAVEGADORES } from './ambiente.mjs'

const ARQUIVOS_DE_TESTE = [
  'testes/e2e/pagina.test.mjs',
  'testes/e2e/formulario.test.mjs',
  'testes/e2e/paginas-secundarias.test.mjs',
  'testes/e2e/fluxo-e-links.test.mjs',
  'testes/e2e/visualizador.test.mjs',
]

function rodarNoNavegador(navegador) {
  return new Promise((resolver) => {
    const processo = spawn(process.execPath, ['--test', '--test-concurrency=1', ...ARQUIVOS_DE_TESTE], {
      env: { ...process.env, NAVEGADOR: navegador, DIST_CONSTRUIDO: '1' },
    })
    const saida = []
    processo.stdout.on('data', (parte) => saida.push(parte))
    processo.stderr.on('data', (parte) => saida.push(parte))
    processo.on('error', (erro) => saida.push(Buffer.from(`não consegui rodar os testes: ${erro.message}\n`)))
    // `close` vem também depois de um erro de spawn, com código diferente de zero
    processo.on('close', (codigo) => {
      console.log(`\n=== ${navegador} ===\n${Buffer.concat(saida)}`)
      resolver(codigo === 0)
    })
  })
}

await construirSeNecessario()
const aprovacoes = await Promise.all(NAVEGADORES.map(rodarNoNavegador))
const reprovados = NAVEGADORES.filter((_, i) => !aprovacoes[i])
console.log(reprovados.length ? `\nReprovou em: ${reprovados.join(', ')}` : `\nAprovou em: ${NAVEGADORES.join(', ')}`)
process.exit(reprovados.length ? 1 : 0)
