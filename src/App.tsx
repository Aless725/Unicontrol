import { useEffect, useState } from 'react'
import { getNowPlaying, getStatus, pressKey, tuneChannel, wakeTv, type Status } from './api'
import type { KeyName } from './codes'
import { ChannelsView } from './ChannelsView'
import { ControlView } from './ControlView'
import { Diagnostics } from './Diagnostics'
import { InputsSheet } from './InputsSheet'
import { PairModal } from './PairModal'
import { SettingsModal } from './SettingsModal'
import { ShortcutsModal } from './ShortcutsModal'
import { TabBar, type Tab } from './TabBar'
import { loadDesign, saveDesign, type DesignStyle } from './design'
import { setButtonSoundsEnabled, startButtonSounds } from './buttonSounds'
import { loadShortcuts } from './shortcuts'
import { loadFavorites, saveFavorites, type Favorite } from './favorites'
import { haptic } from './press'
import './App.css'

type Theme = 'light' | 'dark'

function initialTheme(): Theme {
  const saved = localStorage.getItem('theme')
  // Oscuro por defecto: se usa a oscuras, con una mano (guía, sección 3).
  if (saved === 'light' || saved === 'dark') return saved
  return 'dark'
}

// Atajos de teclado para usarlo desde la computadora.
const KEYBOARD: Record<string, KeyName> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'enter',
  Escape: 'back',
  Backspace: 'back',
  '+': 'volUp',
  '-': 'volDown',
  m: 'mute',
  PageUp: 'chUp',
  PageDown: 'chDown',
  h: 'home',
  g: 'guide',
  i: 'info',
  ...Object.fromEntries(Array.from({ length: 10 }, (_, n) => [String(n), `num${n}` as KeyName])),
}

type Modal = 'settings' | 'shortcuts' | 'pair' | 'diag' | 'inputs' | null

export default function App() {
  // Se puede abrir directo una sección: http://IP:8080/#canales o #guia (útil como acceso directo)
  const [tab, setTab] = useState<Tab>(() => {
    const h = window.location.hash.replace('#', '')
    return h === 'canales' || h === 'guia' ? (h as Tab) : 'control'
  })
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [design, setDesign] = useState<DesignStyle>(loadDesign)
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem('sound') !== 'off')
  const [shortcuts, setShortcuts] = useState(loadShortcuts)
  const [favorites, setFavorites] = useState<Favorite[]>(loadFavorites)
  const [status, setStatus] = useState<Status | null>(null)
  const [currentUri, setCurrentUri] = useState<string | null>(null)
  const [modal, setModal] = useState<Modal>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.dataset.style = design
    saveDesign(design)
  }, [design])

  useEffect(() => {
    localStorage.setItem('sound', soundOn ? 'on' : 'off')
    setButtonSoundsEnabled(soundOn)
  }, [soundOn])

  useEffect(startButtonSounds, [])

  useEffect(() => {
    saveFavorites(favorites)
  }, [favorites])

  // Estado de la conexión, visible siempre en la cabecera.
  useEffect(() => {
    let alive = true
    async function poll() {
      try {
        const s = await getStatus()
        if (alive) setStatus(s)
      } catch {
        if (alive) setStatus({ online: false, paired: false, psk: false, mac: false })
      }
    }
    void poll()
    const id = setInterval(poll, 10000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [])

  // Canal actual, para resaltarlo en las listas.
  useEffect(() => {
    if (!status?.online) return
    let alive = true
    getNowPlaying()
      .then((np) => alive && setCurrentUri(np.uri))
      .catch(() => alive && setCurrentUri(null))
    return () => {
      alive = false
    }
  }, [status?.online, tab])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), toast.error ? 4500 : 2500)
    return () => clearTimeout(id)
  }, [toast])

  function say(text: string, error = false) {
    setToast({ text, error })
  }

  async function send(name: KeyName) {
    try {
      await pressKey(name)
    } catch (err) {
      say(err instanceof Error ? err.message : 'No se pudo enviar el comando', true)
    }
  }

  async function powerOn() {
    setBusy(true)
    haptic([10, 40, 10]) // vibración más larga para encender o apagar (guía)
    try {
      await wakeTv()
      say('Enviando señal de encendido. Puede tardar unos segundos.')
    } catch (err) {
      say(err instanceof Error ? err.message : 'No se pudo encender', true)
    } finally {
      setBusy(false)
    }
  }

  function toggleFavorite(f: Favorite) {
    setFavorites((prev) => {
      const exists = prev.some((x) => x.uri === f.uri)
      const next = exists ? prev.filter((x) => x.uri !== f.uri) : [...prev, f]
      say(exists ? `Quitado de favoritos: ${f.title}` : `Agregado a favoritos: ${f.title}`)
      return next
    })
  }

  async function tuneFavorite(f: Favorite) {
    try {
      await tuneChannel(f.uri)
      say(`Sintonizando ${f.dispNum ? f.dispNum + ' · ' : ''}${f.title}`)
    } catch (err) {
      say(err instanceof Error ? err.message : 'No se pudo cambiar de canal', true)
    }
  }

  const modalOpen = modal !== null

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (modalOpen) {
        if (e.key === 'Escape') setModal(null)
        return
      }
      const target = e.target as HTMLElement
      if (target.closest('input, textarea, select')) return
      if (tab !== 'control') return
      const name = KEYBOARD[e.key]
      if (!name) return
      e.preventDefault()
      void send(name)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, tab, soundOn])

  const connection = !status
    ? { label: 'Comprobando…', cls: '' }
    : !status.online
      ? { label: 'Sin conexión', cls: 'bad' }
      : status.paired || status.psk
        ? { label: 'Conectada', cls: 'good' }
        : { label: 'Conectada · sin vincular', cls: 'warn' }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>Control TV</h1>
          <p className="sub">Sony KD-55X755F</p>
        </div>
        <div className="topbar-actions">
          <span className={`status ${connection.cls}`} role="status" aria-live="polite">
            <span className="dot" />
            {connection.label}
          </span>
          <button
            className="icon-btn"
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            <span className="material-symbols-rounded">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
          </button>
          <button className="icon-btn" aria-label="Ajustes" onClick={() => setModal('settings')}>
            <span className="material-symbols-rounded">settings</span>
          </button>
        </div>
      </header>

      <TabBar tab={tab} onChange={setTab} />

      <main className="content" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'control' && (
          <ControlView
            send={send}
            onPowerOn={powerOn}
            busy={busy}
            online={status?.online ?? false}
            favorites={favorites}
            onTune={tuneFavorite}
            shortcuts={shortcuts}
            onEditShortcuts={() => setModal('shortcuts')}
            onOpenInputs={() => setModal('inputs')}
            onGoChannels={() => setTab('canales')}
            onGoGuide={() => setTab('guia')}
            currentUri={currentUri}
          />
        )}

        {(tab === 'canales' || tab === 'guia') && (
          <ChannelsView
            mode={tab === 'guia' ? 'guia' : 'canales'}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            currentUri={currentUri}
            onTuned={(t) => say(t)}
            onError={(t) => say(t, true)}
            onOpenTvGuide={() => send('guide')}
          />
        )}
      </main>

      <div className={`toast ${toast?.error ? 'error' : ''} ${toast ? 'show' : ''}`} role="status" aria-live="polite">
        {toast?.text}
      </div>

      {modal === 'settings' && (
        <SettingsModal
          theme={theme}
          onTheme={setTheme}
          design={design}
          onDesign={setDesign}
          soundOn={soundOn}
          onSound={setSoundOn}
          onEditShortcuts={() => setModal('shortcuts')}
          onPair={() => setModal('pair')}
          onDiagnose={() => setModal('diag')}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'shortcuts' && (
        <ShortcutsModal current={shortcuts} onSave={setShortcuts} onClose={() => setModal(null)} />
      )}
      {modal === 'pair' && (
        <PairModal onClose={() => setModal(null)} onMessage={(text, error) => say(text, error)} />
      )}
      {modal === 'diag' && <Diagnostics onClose={() => setModal(null)} />}
      {modal === 'inputs' && (
        <InputsSheet
          onPick={(key) => {
            setModal(null)
            void send(key)
          }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  )
}




