import type { KeyName } from './codes'
import type { Favorite } from './favorites'
import { HoldButton } from './HoldButton'
import { NowPlaying } from './NowPlaying'
import { haptic, pressProps, RepeatButton } from './press'
import { actionOf } from './shortcuts'

interface Props {
  send: (name: KeyName) => void
  onPowerOn: () => void
  busy: boolean
  online: boolean
  favorites: Favorite[]
  onTune: (f: Favorite) => void
  shortcuts: KeyName[]
  onEditShortcuts: () => void
  onOpenInputs: () => void
  onGoChannels: () => void
  onGoGuide: () => void
  currentUri: string | null
}

const NUMBERS: KeyName[] = ['num1', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num8', 'num9']

// Pantalla principal del mando. Las secciones van de lo más usado a lo menos usado.
// Sin conexión, el mando se atenúa y deja de responder (guía, sección 3).
export function ControlView(p: Props) {
  return (
    <div className={`control ${p.online ? '' : 'is-offline'}`}>
      {!p.online && (
        <div className="offline" role="alert">
          <span className="material-symbols-rounded">wifi_off</span>
          <div>
            <strong>La TV no responde</strong>
            <p>Revisa que esté encendida o enciéndela desde aquí. Si sigue sin responder, abre Ajustes → Conexión.</p>
          </div>
          <button className="btn small" onClick={p.onPowerOn} disabled={p.busy}>
            <span className="material-symbols-rounded">bolt</span>
            Encender
          </button>
        </div>
      )}

      {p.favorites.length > 0 && (
        <section className="fav-strip" aria-label="Favoritos">
          <h2 className="section-title">Favoritos</h2>
          <div className="fav-chips">
            {p.favorites.slice(0, 8).map((f) => (
              <button
                key={f.uri}
                className={`chip ${p.currentUri === f.uri ? 'current' : ''}`}
                onClick={() => p.onTune(f)}
                aria-current={p.currentUri === f.uri ? 'true' : undefined}
              >
                <span className="chip-num">{f.dispNum ?? '–'}</span>
                <span className="chip-name">{f.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="control-grid">
        <div className="col col-1">
          <section className="card power-card">
            <div className="power-row">
              <HoldButton
                label="Apagar la TV"
                onConfirm={() => {
                  haptic([10, 40, 10])
                  p.send('power')
                }}
                disabled={!p.online}
              >
                <span className="material-symbols-rounded">power_settings_new</span>
              </HoldButton>
              <div className="power-text">
                <strong>Apagar</strong>
                <span className="muted">Mantén presionado 1 segundo</span>
              </div>
            </div>
          </section>

          <section className="rockers" aria-label="Volumen y canal">
            <div className="rocker">
              <span className="label">Volumen</span>
              <RepeatButton className="round" aria-label="Subir volumen" fn={() => p.send('volUp')}>
                <span className="material-symbols-rounded">add</span>
              </RepeatButton>
              <button className="round" aria-label="Silenciar" {...pressProps(() => p.send('mute'))}>
                <span className="material-symbols-rounded">volume_off</span>
              </button>
              <RepeatButton className="round" aria-label="Bajar volumen" fn={() => p.send('volDown')}>
                <span className="material-symbols-rounded">remove</span>
              </RepeatButton>
            </div>
            <div className="rocker">
              <span className="label">Canal</span>
              <RepeatButton className="round" aria-label="Subir canal" fn={() => p.send('chUp')}>
                <span className="material-symbols-rounded">keyboard_arrow_up</span>
              </RepeatButton>
              <button className="round" aria-label="Ver lista de canales" onClick={p.onGoChannels}>
                <span className="material-symbols-rounded">list</span>
              </button>
              <RepeatButton className="round" aria-label="Bajar canal" fn={() => p.send('chDown')}>
                <span className="material-symbols-rounded">keyboard_arrow_down</span>
              </RepeatButton>
            </div>
          </section>

          <section className="dpad" aria-label="Cruceta">
            <button className="dpad-up" aria-label="Arriba" {...pressProps(() => p.send('up'))}>
              <span className="material-symbols-rounded">keyboard_arrow_up</span>
            </button>
            <button className="dpad-left" aria-label="Izquierda" {...pressProps(() => p.send('left'))}>
              <span className="material-symbols-rounded">keyboard_arrow_left</span>
            </button>
            <button className="dpad-ok" aria-label="OK" {...pressProps(() => p.send('enter'))}>
              OK
            </button>
            <button className="dpad-right" aria-label="Derecha" {...pressProps(() => p.send('right'))}>
              <span className="material-symbols-rounded">keyboard_arrow_right</span>
            </button>
            <button className="dpad-down" aria-label="Abajo" {...pressProps(() => p.send('down'))}>
              <span className="material-symbols-rounded">keyboard_arrow_down</span>
            </button>
          </section>
        </div>

        <div className="col col-2">
          <section className="nav" aria-label="Navegación">
            <button {...pressProps(() => p.send('back'))}>
              <span className="material-symbols-rounded">arrow_back</span>
              Atrás
            </button>
            <button {...pressProps(() => p.send('home'))}>
              <span className="material-symbols-rounded">home</span>
              Inicio
            </button>
            <button onClick={p.onOpenInputs}>
              <span className="material-symbols-rounded">input</span>
              Entrada
            </button>
            <button {...pressProps(() => p.send('options'))}>
              <span className="material-symbols-rounded">more_horiz</span>
              Opciones
            </button>
          </section>

          <section className="card" aria-label="Números">
            <h2 className="section-title">Números</h2>
            <div className="numpad">
              {NUMBERS.map((k, i) => (
                <button key={k} {...pressProps(() => p.send(k))}>
                  {i + 1}
                </button>
              ))}
              <span />
              <button {...pressProps(() => p.send('num0'))}>0</button>
              <span />
            </div>
          </section>

          <section className="card" aria-label="Reproducción">
            <h2 className="section-title">Reproducción</h2>
            <div className="media">
              <button aria-label="Retroceder" {...pressProps(() => p.send('rewind'))}>
                <span className="material-symbols-rounded">fast_rewind</span>
              </button>
              <button aria-label="Reproducir" {...pressProps(() => p.send('play'))}>
                <span className="material-symbols-rounded">play_arrow</span>
              </button>
              <button aria-label="Pausar" {...pressProps(() => p.send('pause'))}>
                <span className="material-symbols-rounded">pause</span>
              </button>
              <button aria-label="Adelantar" {...pressProps(() => p.send('forward'))}>
                <span className="material-symbols-rounded">fast_forward</span>
              </button>
              <button aria-label="Detener" {...pressProps(() => p.send('stop'))}>
                <span className="material-symbols-rounded">stop</span>
              </button>
            </div>
          </section>
        </div>

        <div className="col col-3">
          <NowPlaying />

          <section className="card" aria-label="Accesos">
            <div className="group-head">
              <h2 className="section-title">Accesos</h2>
              <button className="link-btn" onClick={p.onEditShortcuts}>
                <span className="material-symbols-rounded">tune</span>
                Cambiar
              </button>
            </div>
            <div className="shortcuts">
              {p.shortcuts.map((key, i) => {
                const a = actionOf(key)
                return (
                  <button key={i} {...pressProps(() => p.send(a.key))}>
                    <span className="material-symbols-rounded">{a.icon}</span>
                    {a.label}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="wide" aria-label="Secciones">
            <button onClick={p.onGoChannels}>
              <span className="material-symbols-rounded">format_list_numbered</span>
              Canales
            </button>
            <button onClick={p.onGoGuide}>
              <span className="material-symbols-rounded">calendar_month</span>
              Programación
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
