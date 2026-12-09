import { useEffect, useState } from 'react'
import { getInputs, type ExternalInput } from './api'
import type { KeyName } from './codes'

interface Props {
  onPick: (key: KeyName) => void
  onClose: () => void
}

// Entradas de la TV: marca cuáles HDMI tienen un aparato conectado y cambia a la elegida.
export function InputsSheet({ onPick, onClose }: Props) {
  const [inputs, setInputs] = useState<ExternalInput[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getInputs()
      .then(setInputs)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo leer'))
  }, [])

  function keyFor(uri: string): KeyName | null {
    const m = /port=(\d)/.exec(uri)
    if (uri.startsWith('extInput:hdmi') && m && Number(m[1]) >= 1 && Number(m[1]) <= 4) {
      return `hdmi${m[1]}` as KeyName
    }
    return null
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Entradas" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>Entradas</h2>
          <button className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <span className="material-symbols-rounded">close</span>
          </button>
        </header>

        {!inputs && !error && <p className="muted">Consultando entradas…</p>}
        {error && (
          <p className="error" role="alert">
            {error}. Vincula la TV en Ajustes → Conexión para ver qué entradas tienen algo conectado.
          </p>
        )}

        {inputs && (
          <ul className="input-list">
            {inputs.map((i) => {
              const key = keyFor(i.uri)
              return (
                <li key={i.uri}>
                  <button
                    className="input-row"
                    disabled={!key}
                    onClick={() => key && onPick(key)}
                  >
                    <span className="material-symbols-rounded">{i.uri.startsWith('extInput:hdmi') ? 'cable' : 'input'}</span>
                    <span className="input-name">{i.title}</span>
                    <span className={`badge ${i.connected ? 'on' : ''}`}>{i.connected ? 'Conectado' : 'Libre'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
