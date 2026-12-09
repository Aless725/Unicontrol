import { useEffect, useState } from 'react'
import { runDiagnostics, type Diagnosis } from './api'
import { KEYS } from './codes'

interface Props {
  onClose: () => void
}

const ICON: Record<string, string> = { ok: 'check_circle', warn: 'warning', fail: 'cancel' }

export function Diagnostics({ onClose }: Props) {
  const [diag, setDiag] = useState<Diagnosis | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function run() {
    setLoading(true)
    setError(null)
    try {
      setDiag(await runDiagnostics())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo diagnosticar')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void run()
  }, [])

  // Compara nuestras teclas con las que la TV dice tener.
  const keyCheck = (() => {
    if (!diag?.remoteCodes) return null
    const values = new Set(diag.remoteCodes.map((c) => c.value))
    const entries = Object.entries(KEYS) as Array<[string, string]>
    const missing = entries.filter(([, v]) => !values.has(v)).map(([k]) => k)
    return { total: entries.length, ok: entries.length - missing.length, missing }
  })()

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Diagnóstico" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Diagnóstico de la TV</h2>
          <button className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <span className="material-symbols-rounded">close</span>
          </button>
        </header>

        {loading && <p className="muted">Probando conexión con la TV…</p>}
        {error && <p className="error">{error}</p>}

        {diag && (
          <ul className="checks">
            {diag.checks.map((c) => (
              <li key={c.id} className={c.status}>
                <span className="material-symbols-rounded">{ICON[c.status]}</span>
                <div>
                  <strong>{c.label}</strong>
                  <p>{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        )}

        {keyCheck && (
          <p className="muted">
            Teclas de esta web que la TV reconoce: <strong>{keyCheck.ok} de {keyCheck.total}</strong>
            {keyCheck.missing.length > 0 && <> · no reconocidas: {keyCheck.missing.join(', ')}</>}
          </p>
        )}

        <button className="wide-action" onClick={run} disabled={loading}>
          <span className="material-symbols-rounded">refresh</span>
          Volver a probar
        </button>
      </div>
    </div>
  )
}
