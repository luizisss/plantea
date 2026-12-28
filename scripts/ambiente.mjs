// `npm run ambiente`: grava public/modelos/ambiente.bin, o ambiente de luz que a cena 3D lê pronto.
// Rode de novo se o three.js mudar o PMREM ou o RoomEnvironment.
import { writeFile } from 'node:fs/promises'
import { abrirChrome, subirServidor } from '../testes/e2e/ambiente.mjs'

const servidor = await subirServidor()
const chrome = await abrirChrome()
try {
  const pagina = await chrome.newPage()
  const raiz = servidor.resolvedUrls.local[0]
  await pagina.goto(`${raiz}render/pagina.css`)
  const base64 = await pagina.evaluate(async (modulo) => (await import(modulo)).gerarAmbiente(), `${raiz}render/ambiente.js`)
  const arquivo = Buffer.from(base64, 'base64')
  await writeFile(new URL('../public/modelos/ambiente.bin', import.meta.url), arquivo)
  console.log(`public/modelos/ambiente.bin: ${arquivo.length} bytes`)
} finally {
  await chrome.close()
  await servidor.close()
}
