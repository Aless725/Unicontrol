import { useState } from 'react'
import type { KeyName } from './codes'
import { ACTIONS, actionOf, DEFAULT_SHORTCUTS, saveShortcuts, SLOTS } from './shortcuts'

interface Props {
  current: KeyName[]
  onSave: (list: KeyName[]) => void
  onClose: () => void
}

// Editor de accesos: toca un botón (casilla) y luego una acción con ícono para asignarla.
export function ShortcutsModal({ current, onSave, onClose }: Props) {
  const [list, setList] = useState<KeyName[]>(current)
  const [selected, setSelected] = useState(0)

  function assign(key: KeyName) {
    setList((prev) => prev.map((k, i) => (i === selected ? key : k)))
    setSelected((s) => (s + 1) % SLOTS) // avanza a la siguiente casilla para encadenar cambios
  }

  function save() {
    saveShortcuts(list)
    onSave(list)
    onClose()
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet sheet-wide" role="dialog" aria-modal="true" aria-label="Editar accesos" onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <div>
            <h2>Editar accesos</h2>
            <p className="muted">1. Elige una casilla · 2. Toca la acción que quieres ahí</p>
          </div>
          <button className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <span className="material-symbols-rounded">close</span>
          </button>
        </header>

        <h3 className="list-title">Tus accesos</h3>
        <div className="slot-grid">
          {list.map((key, i) => {
            const a = actionOf(key)
            return (
              <button
                key={i}
                className={`slot ${selected === i ? 'selected' : ''}`}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
              >
                <span className="slot-badge">{i + 1}</span>
                <span className="material-symbols-rounded">{a.icon}</span>
                <span className="slot-label">{a.label}</span>
              </button>
            )
          })}
        </div>

        <h3 className="list-title">Acciones disponibles</h3>
        <div className="action-grid">
          {ACTIONS.map((a) => {
            const inUse = list[selected] === a.key
            return (
              <button key={a.key} className={`action ${inUse ? 'active' : ''}`} onClick={() => assign(a.key)} aria-label={`Asignar ${a.label} al acceso ${selected + 1}`}>
                <span className="material-symbols-rounded">{a.icon}</span>
                <span>{a.label}</span>
              </button>
            )
          })}
        </div>

        <div className="sheet-actions">
          <button className="link-btn" onClick={() => setList(DEFAULT_SHORTCUTS)}>
            <span className="material-symbols-rounded">restart_alt</span>
            Restaurar
          </button>
          <button className="btn primary" onClick={save}>
            <span className="material-symbols-rounded">check</span>
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}
