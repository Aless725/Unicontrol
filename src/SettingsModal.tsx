import { useState } from 'react'
import { Toggle } from './bencho/Toggle'
import { WakeSlider } from './bencho/WakeSlider'
import './bencho/WakeSlider.css'
import { DESIGN_LABELS, designToSlider, sliderToDesign, type DesignStyle } from './design'
import { getButtonSound, previewSound, SOUND_OPTIONS, setButtonSound } from './buttonSounds'

interface Props {
  theme: 'light' | 'dark'
  onTheme: (t: 'light' | 'dark') => void
  design: DesignStyle
  onDesign: (d: DesignStyle) => void
  soundOn: boolean
  onSound: (on: boolean) => void
  onEditShortcuts: () => void
  onPair: () => void
  onDiagnose: () => void
  onClose: () => void
}

// Ajustes en tarjetas: cada sección tiene un ícono, un título y una explicación corta.
export function SettingsModal(p: Props) {
  const [sound, setSound] = useState(getButtonSound())

  return (
    <div className="overlay" onClick={p.onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Ajustes" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>Ajustes</h2>
          <button className="icon-btn" aria-label="Cerrar" onClick={p.onClose}>
            <span className="material-symbols-rounded">close</span>
          </button>
        </header>

        <section className="cards">
          <article className="card-s">
            <div className="card-s-head">
              <span className="ic"><span className="material-symbols-rounded">palette</span></span>
              <div>
                <h3>Apariencia</h3>
                <p>Modo y forma de los controles</p>
              </div>
            </div>
            <div className="row-between">
              <span>Modo oscuro</span>
              <Toggle defaultOn={p.theme === 'dark'} onChange={(dark) => p.onTheme(dark ? 'dark' : 'light')} />
            </div>
            <div className="slider-wrap">
              <WakeSlider defaultValue={designToSlider(p.design)} onChange={(v) => p.onDesign(sliderToDesign(v))} />
            </div>
            <div className="seg" role="radiogroup" aria-label="Estilo de diseño">
              {(Object.keys(DESIGN_LABELS) as DesignStyle[]).map((d) => (
                <button key={d} role="radio" aria-checked={d === p.design} className={d === p.design ? 'on' : ''} onClick={() => p.onDesign(d)}>
                  {DESIGN_LABELS[d]}
                </button>
              ))}
            </div>
          </article>

          <article className="card-s">
            <div className="card-s-head">
              <span className="ic"><span className="material-symbols-rounded">volume_up</span></span>
              <div>
                <h3>Sonido</h3>
                <p>Clic suave al tocar cada botón</p>
              </div>
            </div>
            <div className="row-between">
              <span>Activar sonido</span>
              <Toggle defaultOn={p.soundOn} onChange={p.onSound} />
            </div>
            <div className="sound-list" role="radiogroup" aria-label="Tipo de sonido">
              {SOUND_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={sound === o.id}
                  className={`sound-opt ${sound === o.id ? 'on' : ''}`}
                  onClick={() => {
                    setButtonSound(o.id)
                    setSound(o.id)
                    previewSound(o.id)
                  }}
                >
                  <span className="material-symbols-rounded">{sound === o.id ? 'radio_button_checked' : 'radio_button_unchecked'}</span>
                  {o.label}
                </button>
              ))}
            </div>
          </article>

          <article className="card-s">
            <div className="card-s-head">
              <span className="ic"><span className="material-symbols-rounded">dashboard_customize</span></span>
              <div>
                <h3>Accesos</h3>
                <p>Elige qué hacen los 8 botones de acceso rápido</p>
              </div>
            </div>
            <button className="btn full" onClick={p.onEditShortcuts}>
              <span className="material-symbols-rounded">tune</span>
              Editar accesos
            </button>
          </article>

          <article className="card-s">
            <div className="card-s-head">
              <span className="ic"><span className="material-symbols-rounded">wifi</span></span>
              <div>
                <h3>Conexión</h3>
                <p>Vincula la TV si no tienes la clave PSK</p>
              </div>
            </div>
            <div className="btn-row">
              <button className="btn" onClick={p.onPair}>
                <span className="material-symbols-rounded">pin</span>
                Vincular TV
              </button>
              <button className="btn" onClick={p.onDiagnose}>
                <span className="material-symbols-rounded">troubleshoot</span>
                Diagnóstico
              </button>
            </div>
          </article>

          <article className="card-s wide-s">
            <div className="card-s-head">
              <span className="ic"><span className="material-symbols-rounded">keyboard</span></span>
              <div>
                <h3>Atajos de teclado</h3>
                <p>Úsalos desde la computadora</p>
              </div>
            </div>
            <dl className="keys">
              <dt>Flechas</dt><dd>Cruceta</dd>
              <dt>Enter</dt><dd>OK</dd>
              <dt>Esc · Retroceso</dt><dd>Atrás</dd>
              <dt>+ / −</dt><dd>Volumen</dd>
              <dt>RePág / AvPág</dt><dd>Canal</dd>
              <dt>0–9</dt><dd>Números</dd>
              <dt>M · H · G · I</dt><dd>Silencio · Inicio · Guía · Info</dd>
            </dl>
          </article>
        </section>
      </div>
    </div>
  )
}
