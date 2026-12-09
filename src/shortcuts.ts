import type { KeyName } from './codes'

// Acciones que se pueden poner en los botones de "Accesos".
export interface Action {
  key: KeyName
  label: string
  icon: string
}

export const ACTIONS: Action[] = [
  { key: 'netflix', label: 'Netflix', icon: 'movie' },
  { key: 'youtube', label: 'YouTube', icon: 'smart_display' },
  { key: 'hdmi1', label: 'HDMI 1', icon: 'cable' },
  { key: 'hdmi2', label: 'HDMI 2', icon: 'cable' },
  { key: 'hdmi3', label: 'HDMI 3', icon: 'cable' },
  { key: 'hdmi4', label: 'HDMI 4', icon: 'cable' },
  { key: 'tv', label: 'Antena', icon: 'settings_input_antenna' },
  { key: 'input', label: 'Entradas', icon: 'input' },
  { key: 'info', label: 'Info', icon: 'info' },
  { key: 'subtitle', label: 'Subtítulos', icon: 'subtitles' },
  { key: 'guide', label: 'Programación', icon: 'calendar_month' },
  { key: 'mute', label: 'Silencio', icon: 'volume_off' },
  { key: 'picOff', label: 'Pantalla off', icon: 'visibility_off' },
  { key: 'jump', label: 'Canal anterior', icon: 'history' },
  { key: 'home', label: 'Inicio', icon: 'home' },
  { key: 'exit', label: 'Salir', icon: 'logout' },
]

export const SLOTS = 8

export const DEFAULT_SHORTCUTS: KeyName[] = [
  'netflix',
  'youtube',
  'hdmi1',
  'hdmi2',
  'tv',
  'info',
  'subtitle',
  'picOff',
]

const STORAGE_KEY = 'shortcuts'

export function actionOf(key: KeyName): Action {
  return ACTIONS.find((a) => a.key === key) ?? ACTIONS[0]
}

export function loadShortcuts(): KeyName[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (
      Array.isArray(saved) &&
      saved.length === SLOTS &&
      saved.every((k) => ACTIONS.some((a) => a.key === k))
    ) {
      return saved as KeyName[]
    }
  } catch {
    // Si el dato guardado está roto, usamos los valores por defecto.
  }
  return DEFAULT_SHORTCUTS
}

export function saveShortcuts(list: KeyName[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}
