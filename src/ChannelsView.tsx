import { useEffect, useMemo, useState } from 'react'
import { loadChannels, tuneChannel, type Channel } from './api'
import { toFavorite, type Favorite } from './favorites'

interface Props {
  mode: 'canales' | 'guia'
  favorites: Favorite[]
  onToggleFavorite: (f: Favorite) => void
  currentUri: string | null
  onTuned: (text: string) => void
  onError: (text: string) => void
  onOpenTvGuide: () => void
}

// Lista de canales con favoritos. En modo "guía" añade el acceso a la guía de la TV.
export function ChannelsView(p: Props) {
  const [channels, setChannels] = useState<Channel[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [tuning, setTuning] = useState<string | null>(null)

  function load() {
    setError(null)
    setChannels(null)
    loadChannels()
      .then(setChannels)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo cargar'))
  }

  useEffect(load, [])

  const q = query.trim().toLowerCase()
  const match = (f: { title: string; dispNum: string | null }) =>
    !q || f.title.toLowerCase().includes(q) || (f.dispNum ?? '').toLowerCase().startsWith(q)

  const favs = useMemo(() => p.favorites.filter(match), [p.favorites, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => (channels ?? []).filter(match), [channels, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const isFav = (uri: string) => p.favorites.some((f) => f.uri === uri)

  async function tune(c: { uri: string; title: string; dispNum: string | null }) {
    setTuning(c.uri)
    try {
      await tuneChannel(c.uri)
      p.onTuned(`Sintonizando ${c.dispNum ? c.dispNum + ' · ' : ''}${c.title}`)
    } catch (err) {
      p.onError(err instanceof Error ? err.message : 'No se pudo cambiar de canal')
    } finally {
      setTuning(null)
    }
  }

  const title = p.mode === 'guia' ? 'Programación' : 'Canales'

  return (
    <div className="channels-view">
      <header className="page-head">
        <h2>{title}</h2>
        <span className="muted">{channels ? `${channels.length} canales` : ''}</span>
      </header>

      {p.mode === 'guia' && (
        <section className="card guide-card">
          <p>
            La TV no comparte su programación por la red, así que no podemos mostrar horarios aquí. Abre su guía
            nativa o sintoniza un canal desde esta lista.
          </p>
          <button className="btn" onClick={p.onOpenTvGuide}>
            <span className="material-symbols-rounded">calendar_month</span>
            Abrir guía de la TV
          </button>
        </section>
      )}

      <label className="search">
        <span className="material-symbols-rounded">search</span>
        <input
          type="search"
          placeholder="Buscar por nombre o número"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar canal"
        />
      </label>

      {favs.length > 0 && (
        <section aria-label="Favoritos">
          <h3 className="list-title">Favoritos</h3>
          <ul className="ch-list">
            {favs.map((f) => (
              <ChannelRow
                key={f.uri}
                ch={f}
                fav
                current={p.currentUri === f.uri}
                busy={tuning === f.uri}
                onTune={() => tune(f)}
                onToggle={() => p.onToggleFavorite(f)}
              />
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Todos los canales">
        <h3 className="list-title">Todos los canales</h3>

        {!channels && !error && <p className="muted state">Cargando canales…</p>}

        {error && (
          <div className="state error-state" role="alert">
            <p>{error}</p>
            <p className="muted">Comprueba que la TV esté encendida y que estés vinculado o tengas la clave PSK.</p>
            <button className="btn small" onClick={load}>
              <span className="material-symbols-rounded">refresh</span>
              Reintentar
            </button>
          </div>
        )}

        {channels && channels.length === 0 && (
          <p className="muted state">La TV no devolvió canales. Asegúrate de tener canales sintonizados.</p>
        )}

        {channels && channels.length > 0 && all.length === 0 && (
          <p className="muted state">Ningún canal coincide con "{query}".</p>
        )}

        <ul className="ch-list">
          {all.map((c) => (
            <ChannelRow
              key={c.uri}
              ch={toFavorite(c)}
              fav={isFav(c.uri)}
              current={p.currentUri === c.uri}
              busy={tuning === c.uri}
              onTune={() => tune(c)}
              onToggle={() => p.onToggleFavorite(toFavorite(c))}
            />
          ))}
        </ul>
      </section>
    </div>
  )
}

function ChannelRow(props: {
  ch: Favorite
  fav: boolean
  current: boolean
  busy: boolean
  onTune: () => void
  onToggle: () => void
}) {
  const { ch } = props
  return (
    <li className={`ch-row ${props.current ? 'current' : ''}`}>
      <button className="ch-main" onClick={props.onTune} disabled={props.busy} aria-label={`Sintonizar ${ch.title}`}>
        <span className="ch-num">{ch.dispNum ?? '–'}</span>
        <span className="ch-name">{ch.title}</span>
        {props.current && <span className="now-tag">Viendo</span>}
        {props.busy && <span className="muted">…</span>}
      </button>
      <button
        className={`star ${props.fav ? 'on' : ''}`}
        aria-label={props.fav ? `Quitar ${ch.title} de favoritos` : `Agregar ${ch.title} a favoritos`}
        aria-pressed={props.fav}
        onClick={props.onToggle}
      >
        <span className="material-symbols-rounded">{props.fav ? 'star' : 'star_border'}</span>
      </button>
    </li>
  )
}
