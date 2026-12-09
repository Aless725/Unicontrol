import { useEffect, useState } from 'react'
import { getNowPlaying, type NowPlaying as Info } from './api'

// Tarjeta "Reproduciendo": lo que la TV muestra ahora, con ecualizador animado y barra de avance.
export function NowPlaying() {
  const [info, setInfo] = useState<Info | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    async function tick() {
      try {
        const data = await getNowPlaying()
        if (!alive) return
        setInfo(data)
        setError(null)
      } catch (err) {
        if (!alive) return
        setError(err instanceof Error ? err.message : 'Sin conexión con la TV')
      }
    }
    void tick()
    const id = setInterval(tick, 8000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [])

  const live = !!info && !error

  return (
    <section className={`now ${live ? 'live' : 'idle'}`} aria-label="Reproduciendo en la TV">
      <div className="now-top">
        <span className="now-label">
          <span className="now-dot" />
          {live ? 'En pantalla' : 'Sin señal'}
        </span>
        {info?.channel && <span className="now-ch">{info.channel}</span>}
      </div>

      {error ? (
        <div className="now-body">
          <p className="now-title">Sin información</p>
          <p className="now-sub">{error}. Vincula la TV o usa la clave PSK para verlo aquí.</p>
        </div>
      ) : (
        <div className="now-body">
          <p className="now-title">{info?.title ?? 'Cargando…'}</p>
          {info?.subtitle && <p className="now-sub">{info.subtitle}</p>}
        </div>
      )}

      <div className="now-foot">
        <div className="eq" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
        {info?.progress !== null && info?.progress !== undefined ? (
          <div className="now-bar" role="progressbar" aria-valuenow={Math.round(info.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${info.progress * 100}%` }} />
          </div>
        ) : (
          <span className="now-hint">{live ? 'Transmisión en vivo' : ''}</span>
        )}
      </div>
    </section>
  )
}
