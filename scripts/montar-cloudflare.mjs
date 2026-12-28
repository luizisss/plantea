// Monta build/cloudflare/ a partir do dist/: o site fica no caminho base (/plantea/).
// A raiz do domínio redireciona para o site e ganha a página 404, que o Cloudflare procura na pasta mais próxima.
import { cp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import site from '../site.config.js'

const raiz = join(import.meta.dirname, '..')
const destino = join(raiz, 'build', 'cloudflare')

if (!process.env.SITE_URL) throw new Error('Defina SITE_URL no .env (veja .env.example)')

await rm(destino, { recursive: true, force: true })
await cp(join(raiz, 'dist'), join(destino, site.base), { recursive: true })
await cp(join(raiz, 'dist', '404.html'), join(destino, '404.html'))
await writeFile(join(destino, '_redirects'), `/ ${site.base} 302\n`)
