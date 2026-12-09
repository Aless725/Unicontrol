import { KEYS, type KeyName } from './codes'

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(explain(res.status, data))
  return data as T
}

// Traduce los errores típicos a algo accionable.
function explain(status: number, data: { error?: string } | null): string {
  if (data?.error) return data.error
  if (status === 502 || status === 504) {
    return 'No hay servidor respondiendo en /api. Ejecuta "npm run build" y luego "npm start" (o start.bat) y deja esa ventana abierta.'
  }
  return `Error ${status}`
}

export function pressKey(name: KeyName) {
  return post<{ ok: boolean }>('/api/ircc', { code: KEYS[name] })
}

export function wakeTv() {
  return post<{ ok: boolean }>('/api/wol', {})
}

// Llamada a la API REST de la TV (avContent, system, audio).
export async function tvRest(service: string, method: string, params: unknown[] = [], version = '1.0') {
  const data = await post<{ result?: unknown; error?: [number, string] }>('/api/rest', {
    service,
    method,
    params,
    version,
  })
  if (data.error) throw new Error(data.error[1] ?? 'La TV devolvió un error')
  return data.result
}

// Paso 1: pide a la TV que muestre un PIN en pantalla.
export function startPairing() {
  return post<{ ok: boolean; waiting?: boolean; paired?: boolean; message: string }>('/api/pair/start', {})
}

// Paso 2: manda el PIN que se ve en la TV.
export function confirmPairing(pin: string) {
  return post<{ ok: boolean; paired?: boolean; message: string }>('/api/pair/confirm', { pin })
}

export interface DiagCheck {
  id: string
  label: string
  status: 'ok' | 'warn' | 'fail'
  detail: string
}

export interface Diagnosis {
  ip: string
  checks: DiagCheck[]
  remoteCodes: Array<{ name: string; value: string }> | null
}

export async function runDiagnostics(): Promise<Diagnosis> {
  const res = await fetch('/api/diagnose')
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(explain(res.status, data))
  return data as Diagnosis
}

export interface Channel {
  title: string
  uri: string
  // Número de canal tal como lo muestra la TV (por ejemplo "1.1" en ISDB-T).
  dispNum: string | null
  sortKey: number
}

// Sintoniza un canal por su URI (por ejemplo tv:isdbgt?...).
export function tuneChannel(uri: string) {
  return tvRest('avContent', 'setPlayContent', [{ uri }])
}

// Pide la lista de canales de cada sintonizador y la une. Las TV de Latinoamérica usan ISDB-T;
// Sony solo responde a getContentList con la versión 1.5 de la API.
export async function loadChannels(): Promise<Channel[]> {
  const sources = ['tv:isdbgt', 'tv:isdbt', 'tv:isdbs', 'tv:dvbt', 'tv:dvbc', 'tv:dvbs']
  const PAGE = 50
  const channels: Channel[] = []
  const seen = new Set<string>()
  let lastError: unknown = null
  let answered = false

  for (const uri of sources) {
    try {
      for (let stIdx = 0; stIdx < 20 * PAGE; stIdx += PAGE) {
        const result = (await tvRest('avContent', 'getContentList', [{ uri, stIdx, cnt: PAGE }], '1.5')) as
          | Array<Array<{ title?: string; uri?: string; dispNum?: string | number }>>
          | undefined
        answered = true
        const items = result?.[0] ?? []
        for (const item of items) {
          if (!item.uri || seen.has(item.uri)) continue
          seen.add(item.uri)
          const disp = item.dispNum !== undefined && item.dispNum !== '' ? String(item.dispNum) : null
          channels.push({
            title: item.title || item.uri,
            uri: item.uri,
            dispNum: disp,
            sortKey: disp !== null && isFinite(Number(disp)) ? Number(disp) : 1e9,
          })
        }
        if (items.length < PAGE) break
      }
    } catch (err) {
      lastError = err
    }
  }

  if (channels.length === 0 && lastError && !answered) throw lastError
  return channels.sort((a, b) => a.sortKey - b.sortKey)
}
export interface NowPlaying {
  title: string
  subtitle: string | null
  channel: string | null
  uri: string | null
  progress: number | null // 0..1, solo si la TV informa duración y posición
}

// Lo que la TV está reproduciendo ahora (canal, programa, avance).
export async function getNowPlaying(): Promise<NowPlaying> {
  let result: Array<Record<string, unknown>> | undefined
  try {
    result = (await tvRest('avContent', 'getPlayingContentInfo', [])) as Array<Record<string, unknown>> | undefined
  } catch (err) {
    // Con una app abierta, la TV no informa de canal: no es un error de conexión.
    if (err instanceof Error && /Illegal State/i.test(err.message)) {
      return { title: 'Otra app o pantalla', subtitle: 'La TV no está sintonizando un canal', channel: null, uri: null, progress: null }
    }
    throw err
  }
  const info = result?.[0] ?? {}
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
  const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v !== '' && !isNaN(Number(v)) ? Number(v) : null)

  const channelTitle = str(info.title)
  const program = str(info.programTitle)
  const duration = num(info.durationSec)
  const position = num(info.positionSec)
  const dispNum = num(info.dispNum) ?? str(info.dispNum)

  return {
    title: program ?? channelTitle ?? str(info.source) ?? 'Sin información',
    subtitle: program && channelTitle ? channelTitle : (str(info.source)?.startsWith('tv:') ? null : str(info.source)),
    channel: dispNum !== null ? String(dispNum) : null,
    uri: str(info.uri),
    progress: duration && position !== null && duration > 0 ? Math.min(1, Math.max(0, position / duration)) : null,
  }
}




export interface Status {
  online: boolean
  paired: boolean
  psk: boolean
  mac: boolean
}

// Estado rápido de la conexión con la TV (lo consulta la cabecera).
export async function getStatus(): Promise<Status> {
  const res = await fetch('/api/status')
  if (!res.ok) throw new Error('Servidor no disponible')
  return res.json()
}

export interface ExternalInput {
  uri: string
  title: string
  connected: boolean
}

// Qué entradas HDMI tienen un aparato conectado (la TV lo informa por la API).
export async function getInputs(): Promise<ExternalInput[]> {
  const result = (await tvRest('avContent', 'getCurrentExternalInputsStatus', [], '1.1')) as
    | Array<Array<{ uri?: string; title?: string; connection?: boolean }>>
    | undefined
  return (result?.[0] ?? [])
    .filter((i) => i.uri)
    .map((i) => ({ uri: i.uri as string, title: i.title || i.uri || '', connected: i.connection === true }))
}


