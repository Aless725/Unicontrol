export type Tab = 'control' | 'canales' | 'guia'

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'control', label: 'Control', icon: 'settings_remote' },
  { id: 'canales', label: 'Canales', icon: 'format_list_numbered' },
  { id: 'guia', label: 'Programación', icon: 'calendar_month' },
]

interface Props {
  tab: Tab
  onChange: (t: Tab) => void
}

// Pestañas: cada parte de la app tiene su lugar fijo y visible.
export function TabBar({ tab, onChange }: Props) {
  function onKey(e: React.KeyboardEvent, index: number) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (index + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length
    onChange(TABS[next].id)
    document.getElementById(`tab-${TABS[next].id}`)?.focus()
  }

  return (
    <nav className="tabs" role="tablist" aria-label="Secciones">
      {TABS.map((t, i) => (
        <button
          key={t.id}
          id={`tab-${t.id}`}
          role="tab"
          aria-selected={tab === t.id}
          tabIndex={tab === t.id ? 0 : -1}
          className={tab === t.id ? 'active' : ''}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKey(e, i)}
        >
          <span className="material-symbols-rounded">{t.icon}</span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
