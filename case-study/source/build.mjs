// Builds ../index.html: one self-contained file with every screenshot inlined,
// and copies it to public/smartvision/ so the portfolio serves it at <site>/smartvision/.
// Usage (from this folder):  node build.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const html = readFileSync(join(here, 'template.html'), 'utf8').replace(/\{\{img:([\w-]+)\}\}/g, (_, name) =>
  'data:image/webp;base64,' + readFileSync(join(here, 'images', name + '.webp')).toString('base64'))
writeFileSync(join(here, '..', 'index.html'), html)
const pub = join(here, '..', '..', 'public', 'smartvision')
mkdirSync(pub, { recursive: true })
writeFileSync(join(pub, 'index.html'), html)
writeFileSync(join(pub, 'thumb.webp'), readFileSync(join(here, 'images', 'review2.webp')))
console.log('Wrote case-study/index.html', Math.round(html.length / 1024) + ' KB')
