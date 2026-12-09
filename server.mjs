// Servidor local: sirve la web (carpeta dist/) y reenvía los comandos a la TV Sony.
// Así el navegador no choca con CORS y la clave PSK nunca sale al navegador.
// Sin dependencias: solo módulos integrados de Node 18+.
import dgram from 'node:dgram'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isSea } from 'node:sea'

// Carpeta base: la del propio .exe (si está empaquetado) o la del proyecto.
// dist/, config.json y pairing.json siempre se buscan junto al ejecutable.
const ROOT = isSea() ? path.dirname(process.execPath) : path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(ROOT, 'dist')
const CONFIG_PATH = path.join(ROOT, 'config.json')

const fileCfg = existsSync(CONFIG_PATH) ? JSON.parse(readFileSync(CONFIG_PATH, 'utf8')) : {}
const TV_IP = process.env.TV_IP ?? fileCfg.tvIp
const TV_PSK = process.env.TV_PSK ?? fileCfg.psk ?? ''
const TV_MAC = process.env.TV_MAC ?? fileCfg.mac ?? ''
const PORT = Number(process.env.PORT ?? fileCfg.port ?? 8080)

if (!TV_IP) {
  console.error('Falta la IP de la TV. Crea config.json (ver config.example.json).')
  process.exit(1)
}

// Vinculación por PIN: la cookie "auth=" que da la TV se guarda aquí (pairing.json, no se sube a git).
const PAIR_PATH = path.join(ROOT, 'pairing.json')
const REG_CLIENT = 'control-tv-web'
let pairCookie = existsSync(PAIR_PATH) ? JSON.parse(readFileSync(PAIR_PATH, 'utf8')).cookie ?? '' : ''

// Cabeceras de autenticación: clave PSK si la pusiste, o la cookie de vinculación.
function authHeaders() {
  if (TV_PSK) return { 'X-Auth-PSK': TV_PSK }
  if (pairCookie) return { Cookie: pairCookie }
  return {}
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}

// Servicios de la API REST de Sony que se permiten reenviar (lista blanca).
const ALLOWED_SERVICES = new Set(['avContent', 'system', 'audio', 'appControl'])
const BASE64_RE = /^[A-Za-z0-9+/=]{4,64}$/

// Puertos que usan las apps de Google / Android TV para controlar la TV.
const GOOGLE_PORTS = [
  { port: 6466, name: 'Android TV Remote (app Google TV / Control de Google)' },
  { port: 8008, name: 'Google Cast' },
]

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 100_000) reject(new Error('Body demasiado grande'))
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('JSON inválido'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(obj))
}

// Envía una tecla IRCC (SOAP) a la TV. Devuelve el código HTTP de la TV.
async function sendIrcc(code) {
  const xml =
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">' +
    '<s:Body><u:X_SendIRCC xmlns:u="urn:schemas-sony-com:service:IRCC:1">' +
    `<IRCCCode>${code}</IRCCCode>` +
    '</u:X_SendIRCC></s:Body></s:Envelope>'
  const r = await fetch(`http://${TV_IP}/sony/ircc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=UTF-8',
      SOAPACTION: '"urn:schemas-sony-com:service:IRCC:1#X_SendIRCC"',
      ...authHeaders(),
    },
    body: xml,
    signal: AbortSignal.timeout(5000),
  })
  return r.status
}

// Llamada JSON-RPC a la API REST de la TV (/sony/<servicio>).
// Devuelve { status, data } para poder distinguir clave incorrecta de otros errores.
async function callRest(service, body) {
  const r = await fetch(`http://${TV_IP}/sony/${service}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  })
  const text = await r.text()
  let data = null
  try {
    data = JSON.parse(text)
  } catch {
    data = null
  }
  return { status: r.status, data, text }
}

// Llamada actRegister (vinculación). Devuelve el estado y la cookie "auth=" si la TV la da.
async function registerWith(extraHeaders) {
  const body = {
    method: 'actRegister',
    version: '1.0',
    id: 1,
    params: [
      { clientid: REG_CLIENT, nickname: 'Control TV' },
      [{ clientid: REG_CLIENT, nickname: 'Control TV', value: 'yes', function: 'WOL' }],
    ],
  }
  const r = await fetch(`http://${TV_IP}/sony/accessControl`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  })
  await r.text()
  const cookies = r.headers.getSetCookie?.() ?? []
  const cookie = cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('auth='))
  return { status: r.status, cookie }
}

function saveCookie(cookie, res) {
  pairCookie = cookie
  writeFileSync(PAIR_PATH, JSON.stringify({ cookie }, null, 2))
  return sendJson(res, 200, { ok: true, paired: true, message: 'TV vinculada' })
}

// Comprueba si un puerto TCP de la TV acepta conexiones.
function probeTcp(host, port, timeout = 2500) {
  return new Promise((resolve) => {
    const sock = net.connect({ host, port })
    const done = (ok) => {
      sock.destroy()
      resolve(ok)
    }
    sock.setTimeout(timeout, () => done(false))
    sock.once('connect', () => done(true))
    sock.once('error', () => done(false))
  })
}

// Wake-on-LAN: manda el "magic packet" para encender la TV desde standby.
function wakeOnLan(mac) {
  const hex = mac.replace(/[^a-fA-F0-9]/g, '')
  if (hex.length !== 12) throw new Error('MAC inválida en config.json')
  const packet = Buffer.alloc(102, 0xff)
  const macBuf = Buffer.from(hex, 'hex')
  for (let i = 0; i < 16; i++) macBuf.copy(packet, 6 + i * 6)
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket('udp4')
    sock.once('error', (err) => {
      sock.close()
      reject(err)
    })
    sock.bind(() => {
      sock.setBroadcast(true)
      sock.send(packet, 9, '255.255.255.255', (err) => {
        sock.close()
        err ? reject(err) : resolve()
      })
    })
  })
}

// Diagnóstico completo: qué funciona entre este PC y la TV.
async function diagnose() {
  const checks = []
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail })

  // 1. ¿La TV existe en la red y responde?
  const reachable = await probeTcp(TV_IP, 80)
  add(
    'network',
    'La TV responde en la red',
    reachable ? 'ok' : 'fail',
    reachable
      ? `IP ${TV_IP}, puerto 80 abierto`
      : `Sin respuesta en ${TV_IP}:80. Revisa que la TV esté encendida (no apagada del todo), la IP y que estés en la misma WiFi.`,
  )

  let remoteCodes = null
  if (reachable) {
    // 2. ¿La clave PSK es correcta y el Control IP está activo?
    const power = await callRest('system', { method: 'getPowerStatus', params: [], id: 1, version: '1.0' })
    if (power.status === 401 || power.status === 403) {
      add(
        'psk',
        'Clave PSK aceptada',
        'fail',
        'La TV rechazó la clave. Revisa en la TV: Control IP → "Normal y Clave precompartida" y que la clave sea la de config.json.',
      )
    } else if (power.data?.result) {
      add('psk', 'Clave PSK aceptada', 'ok', 'Control IP activo y clave correcta')
      const st = power.data.result[0]?.status
      add('power', 'Estado de energía', 'ok', st === 'active' ? 'Encendida' : `Estado: ${st ?? 'desconocido'} (en standby, usa Encender)`)
    } else {
      add(
        'psk',
        'Clave PSK aceptada',
        'warn',
        `La TV respondió ${power.status}: ${power.data?.error?.[1] ?? power.text.slice(0, 120)}`,
      )
    }

    // 3. Modelo y nombre de la TV
    const info = await callRest('system', { method: 'getSystemInformation', params: [], id: 1, version: '1.0' })
    if (info.data?.result?.[0]) {
      const r = info.data.result[0]
      add('info', 'Modelo de la TV', 'ok', `${r.model ?? '?'} · ${r.name ?? ''} · sistema ${r.generation ?? ''}`.trim())
    } else {
      add('info', 'Modelo de la TV', 'warn', 'No se pudo leer (no es grave)')
    }

    // 4. Lista de códigos IRCC reales de la TV (el front los compara con los de codes.ts)
    const rc = await callRest('system', { method: 'getRemoteControllerInfo', params: [], id: 1, version: '1.0' })
    const list = rc.data?.result?.[1]
    if (Array.isArray(list)) {
      remoteCodes = list.map((x) => ({ name: x.name, value: x.value }))
      add('ircc', 'Códigos del control (IRCC)', 'ok', `La TV tiene ${remoteCodes.length} teclas disponibles`)
    } else {
      add('ircc', 'Códigos del control (IRCC)', 'warn', 'No se pudo leer la lista de teclas')
    }

    // 5. Lista de canales de antena / cable
    const ch = await callRest('avContent', {
      method: 'getContentList',
      params: [{ uri: 'tv:isdbgt', stIdx: 0, cnt: 1 }],
      id: 1,
      version: '1.5',
    })
    if (ch.data?.result?.[0]?.length) {
      add('channels', 'Lista de canales', 'ok', 'La TV devuelve canales de antena')
    } else if (ch.data?.error) {
      add('channels', 'Lista de canales', 'warn', `La TV devolvió: ${ch.data.error[1]}. Puede que no tenga canales sintonizados o que esta versión de API no aplique.`)
    } else {
      add('channels', 'Lista de canales', 'warn', 'Sin canales de antena (puede ser que solo tengas cable o satélite, o aún no hayas buscado canales)')
    }
  }

  // 6. Puertos de apps de Google / Android TV (no dependen del Control IP)
  for (const g of GOOGLE_PORTS) {
    const open = await probeTcp(TV_IP, g.port)
    add(
      `port-${g.port}`,
      g.name,
      open ? 'ok' : 'warn',
      open
        ? `Puerto ${g.port} abierto: las apps de Google podrían ver la TV`
        : `Puerto ${g.port} cerrado: la app de Google TV quizá no la encuentre (no es tu app de control de esta web)`,
    )
  }

  // 7. Vinculación por PIN
  add(
    'pair',
    'Vinculada con PIN',
    pairCookie ? 'ok' : 'warn',
    pairCookie ? 'Esta app ya está vinculada con la TV' : 'No vinculada. Usa "Vincular TV" si no tienes clave PSK.',
  )

  // 8. Encender desde standby
  add(
    'wol',
    'Encender desde standby (Wake-on-LAN)',
    TV_MAC ? 'ok' : 'warn',
    TV_MAC ? `MAC ${TV_MAC} configurada` : 'Falta "mac" en config.json. Sin eso el botón Encender no funciona.',
  )

  return { ip: TV_IP, checks, remoteCodes }
}

async function handleApi(req, res, pathname) {
  // Estado rápido para la cabecera: ¿la TV responde? ¿hay vinculación o clave?
  if (pathname === '/api/status') {
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Usa GET' })
    const online = await probeTcp(TV_IP, 80, 1500)
    return sendJson(res, 200, { online, paired: pairCookie !== '', psk: TV_PSK !== '', mac: TV_MAC !== '' })
  }
  if (pathname === '/api/diagnose') {
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'Usa GET' })
    return sendJson(res, 200, await diagnose())
  }

  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Usa POST' })
  const body = await readBody(req)

  if (pathname === '/api/pair/start' || pathname === '/api/pair/confirm') {
    const pin = typeof body.pin === 'string' ? body.pin.trim() : ''
    if (pathname === '/api/pair/confirm' && !/^\d{4}$/.test(pin)) {
      return sendJson(res, 400, { error: 'El PIN son 4 números' })
    }
    // Primer paso sin credenciales: la TV muestra el PIN en pantalla.
    // Segundo paso: el PIN va como contraseña Basic con usuario vacío.
    const headers = pathname === '/api/pair/confirm'
      ? { Authorization: 'Basic ' + Buffer.from(':' + pin).toString('base64') }
      : {}
    const r = await registerWith(headers)

    if (pathname === '/api/pair/start') {
      if (r.status === 401) return sendJson(res, 200, { ok: true, waiting: true, message: 'Mira el PIN en la pantalla de la TV' })
      if (r.cookie) return saveCookie(r.cookie, res)
      return sendJson(res, 502, { error: `La TV respondió ${r.status} al pedir el PIN` })
    }

    if (r.status === 401 || r.status === 403) {
      return sendJson(res, 401, { error: 'PIN incorrecto o expirado. Pide uno nuevo (el PIN dura poco en pantalla).' })
    }
    if (r.cookie) return saveCookie(r.cookie, res)
    return sendJson(res, 502, { error: `La TV respondió ${r.status} al confirmar el PIN` })
  }

  if (pathname === '/api/ircc') {
    if (typeof body.code !== 'string' || !BASE64_RE.test(body.code)) {
      return sendJson(res, 400, { error: 'Código IRCC inválido' })
    }
    const status = await sendIrcc(body.code)
    if (status === 401 || status === 403) {
      return sendJson(res, 502, { error: 'La TV rechazó la clave PSK (revisa config.json)' })
    }
    if (status < 200 || status >= 300) return sendJson(res, 502, { error: `La TV respondió ${status}` })
    return sendJson(res, 200, { ok: true })
  }

  if (pathname === '/api/rest') {
    if (!ALLOWED_SERVICES.has(body.service) || typeof body.method !== 'string') {
      return sendJson(res, 400, { error: 'Servicio o método no permitido' })
    }
    const { status, data, text } = await callRest(body.service, {
      method: body.method,
      params: Array.isArray(body.params) ? body.params : [],
      id: 1,
      version: typeof body.version === 'string' ? body.version : '1.0',
    })
    if (status === 401 || status === 403) {
      return sendJson(res, 502, { error: 'La TV rechazó la clave PSK (revisa config.json)' })
    }
    if (!data) return sendJson(res, 502, { error: `Respuesta inesperada de la TV (${status}): ${text.slice(0, 120)}` })
    return sendJson(res, 200, data)
  }

  if (pathname === '/api/wol') {
    if (!TV_MAC) return sendJson(res, 400, { error: 'Falta la MAC en config.json (campo "mac")' })
    await wakeOnLan(TV_MAC)
    return sendJson(res, 200, { ok: true })
  }

  return sendJson(res, 404, { error: 'No existe' })
}

async function handleStatic(req, res, pathname) {
  const safePath = path.normalize(path.join(DIST, decodeURIComponent(pathname)))
  if (!safePath.startsWith(DIST)) {
    res.writeHead(403).end()
    return
  }
  try {
    const file = await readFile(safePath)
    res.writeHead(200, { 'Content-Type': MIME[path.extname(safePath)] ?? 'application/octet-stream' })
    res.end(file)
  } catch {
    // Ruta de la app (SPA): devuelve index.html
    const index = await readFile(path.join(DIST, 'index.html'))
    res.writeHead(200, { 'Content-Type': MIME['.html'] }).end(index)
  }
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  try {
    if (pathname.startsWith('/api/')) await handleApi(req, res, pathname)
    else await handleStatic(req, res, pathname)
  } catch (err) {
    const timeout = err?.name === 'TimeoutError' || err?.name === 'AbortError'
    const msg = err instanceof Error ? err.message : String(err)
    if (!res.headersSent) {
      sendJson(res, timeout ? 504 : 502, {
        error: timeout ? 'La TV no respondió (¿está encendida y en la misma red?)' : msg,
      })
    }
  }
})

server.listen(PORT, '0.0.0.0', () => {
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => `http://${i.address}:${PORT}`)
  console.log(`Control de TV listo (TV: ${TV_IP})`)
  console.log(`Abre desde cualquier dispositivo de tu WiFi:`)
  lan.forEach((u) => console.log(`  ${u}`))
})


