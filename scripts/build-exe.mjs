// Genera release/Unicontrol/: un unicontrol.exe (Node empaquetado con el servidor)
// junto a dist/ y la plantilla de configuración. Uso: npm run build:exe
import { spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'
import { inject } from 'postject'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BUILD = path.join(ROOT, 'release', 'build')
const OUT = path.join(ROOT, 'release', 'Unicontrol')
const SENTINEL = 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'

function run(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' })
  if (r.status !== 0) throw new Error(`Falló: ${cmd} ${args.join(' ')}`)
}

if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) run(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'])

rmSync(path.join(ROOT, 'release'), { recursive: true, force: true })
mkdirSync(BUILD, { recursive: true })
mkdirSync(OUT, { recursive: true })

// 1. Empaquetar server.mjs en un único archivo CommonJS (requisito de Node SEA).
const bundle = await rolldown({ input: path.join(ROOT, 'server.mjs'), platform: 'node' })
await bundle.write({ file: path.join(BUILD, 'server.cjs'), format: 'cjs' })

// 2. Generar el blob de la aplicación.
const seaConfig = path.join(BUILD, 'sea-config.json')
writeFileSync(seaConfig, JSON.stringify({
  main: path.join(BUILD, 'server.cjs'),
  output: path.join(BUILD, 'sea-prep.blob'),
  disableExperimentalSEAWarning: true,
}))
run(process.execPath, ['--experimental-sea-config', seaConfig])

// 3. Copiar el ejecutable de Node e insertar el blob.
const exe = path.join(OUT, 'unicontrol.exe')
copyFileSync(process.execPath, exe)
await inject(exe, 'NODE_SEA_BLOB', readFileSync(path.join(BUILD, 'sea-prep.blob')), {
  sentinelFuse: SENTINEL,
})

// 4. Archivos que el ejecutable lee junto a él.
cpSync(path.join(ROOT, 'dist'), path.join(OUT, 'dist'), { recursive: true })
copyFileSync(path.join(ROOT, 'config.example.json'), path.join(OUT, 'config.example.json'))
writeFileSync(path.join(OUT, 'LEEME.txt'), [
  'Unicontrol para Windows',
  '',
  '1. Copia config.example.json como config.json y pon la IP de tu TV (y la MAC para Encender).',
  '2. Doble clic en unicontrol.exe. Déjalo abierto: es el servidor que habla con la TV.',
  '3. Abre en el navegador la dirección que muestra la ventana (por ejemplo http://192.168.0.102:8080).',
  '',
  'Esta carpeta debe quedarse completa: unicontrol.exe, dist/ y config.json juntos.',
  'pairing.json (la vinculación con la TV) también se crea aquí.',
  '',
].join('\r\n'))

rmSync(BUILD, { recursive: true, force: true })
console.log(`\nListo: ${exe}`)
