import { load, press, release, setPath } from 'button-sounds'

// Sonidos de botón de button-sounds (MIT, Josh Comeau), servidos desde public/sounds/btn
// para que funcionen en la red local sin internet.
type Sound = Parameters<typeof press>[0]

// Solo sonidos suaves y discretos: en casa, a cualquier hora, no deben sobresaltar.
export const SOUND_OPTIONS: Array<{ id: Sound; label: string }> = [
  { id: 'hi75-soft', label: 'Teclado suave' },
  { id: 'halo-soft', label: 'Tecla redonda' },
  { id: 'uhk-soft', label: 'Teclado silencioso' },
  { id: 'asus-mouse', label: 'Clic de ratón' },
  { id: 'rival-3', label: 'Clic ligero' },
]

const VOLUME = 0.25 // el autor recomienda 0.25–0.5; bajo para no sobresaltar

const KEY = 'btnSound'
let current: Sound = loadChoice()
let enabled = true
let started = false

function loadChoice(): Sound {
  const saved = localStorage.getItem(KEY)
  const found = SOUND_OPTIONS.find((o) => o.id === saved)
  return found ? found.id : 'hi75-soft'
}

export function getButtonSound(): Sound {
  return current
}

export function setButtonSound(id: Sound) {
  current = id
  localStorage.setItem(KEY, id)
  load(id)
}

export function setButtonSoundsEnabled(on: boolean) {
  enabled = on
}

// Reproduce una vez el sonido elegido (para que el usuario lo escuche al elegirlo).
export function previewSound(id: Sound) {
  press(id, { volume: VOLUME })
  setTimeout(() => release(id, { volume: VOLUME }), 120)
}

// Un solo listener para todos los botones: suena al presionar y termina al soltar.
export function startButtonSounds() {
  if (started || typeof window === 'undefined') return
  started = true
  setPath('/sounds/btn')
  load(current)

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!enabled) return
      const btn = (e.target as Element | null)?.closest?.('button') as HTMLButtonElement | null
      if (!btn || btn.disabled) return
      // Los botones de cerrar y de navegación entre pestañas no suenan: no son acciones del control.
      if (btn.closest('.tabs') || btn.getAttribute('aria-label') === 'Cerrar') return
      const name = current
      press(name, { volume: VOLUME })
      // Soltar el botón suena aunque el puntero se salga de él (ver docs de button-sounds).
      window.addEventListener('pointerup', () => release(name, { volume: VOLUME }), { once: true })
    },
    { passive: true },
  )
}
