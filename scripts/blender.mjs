// Roda um script Python no Blender sem janela:
//   node scripts/blender.mjs <script.py> [argumentos do script...]
// O executável vem da variável BLENDER (caminho completo) ou do PATH.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const NOMES_EXECUTAVEL = process.platform === 'win32' ? ['blender.exe'] : ['blender']

/**
 * Caminho do executável do Blender: BLENDER tem prioridade; senão, o primeiro do PATH.
 * @param {{ BLENDER?: string, PATH?: string, Path?: string }} ambiente
 * @param {(caminho: string) => boolean} [existe]
 * @param {string[]} [nomes] nomes do executável procurados no PATH
 * @returns {string}
 */
export function localizarBlender(ambiente, existe = existsSync, nomes = NOMES_EXECUTAVEL) {
  if (ambiente.BLENDER) {
    if (existe(ambiente.BLENDER)) return ambiente.BLENDER
    throw new Error(`BLENDER aponta para um arquivo que não existe: ${ambiente.BLENDER}`)
  }
  const pastas = (ambiente.PATH ?? ambiente.Path ?? '').split(delimiter).filter(Boolean)
  for (const pasta of pastas) {
    for (const nome of nomes) {
      const candidato = join(pasta, nome)
      if (existe(candidato)) return candidato
    }
  }
  throw new Error(
    'Blender não encontrado. Defina BLENDER com o caminho do executável ' +
      '(ex.: BLENDER="C:/Ferramentas/blender-4.5/blender.exe") ou coloque o blender no PATH.',
  )
}

/**
 * Roda o script no Blender sem janela, com as configurações de fábrica.
 * @param {string} executavel
 * @param {string} script
 * @param {string[]} argumentos
 * @returns {number} código de saída do Blender
 */
export function rodarNoBlender(executavel, script, argumentos) {
  const resultado = spawnSync(
    executavel,
    ['--background', '--factory-startup', '--python-exit-code', '1', '--python', script, '--', ...argumentos],
    { stdio: 'inherit' },
  )
  if (resultado.error) throw resultado.error
  return resultado.status ?? 1
}

function principal([script, ...argumentos]) {
  if (!script) {
    console.error('Uso: node scripts/blender.mjs <script.py> [argumentos...]')
    return 2
  }
  try {
    return rodarNoBlender(localizarBlender(process.env), script, argumentos)
  } catch (erro) {
    console.error(erro.message)
    return 1
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2))
}
