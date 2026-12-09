import { useEffect, useRef, useState } from 'react'

interface Props {
  onConfirm: () => void
  disabled?: boolean
  label: string
  children: React.ReactNode
}

// Botón que exige mantener presionado (por defecto 900 ms) para evitar pulsaciones accidentales.
export function HoldButton({ onConfirm, disabled, label, children }: Props) {
  const [progress, setProgress] = useState(0)
  const start = useRef<number | null>(null)
  const raf = useRef<number | null>(null)
  const HOLD_MS = 900

  function stop() {
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
    start.current = null
    setProgress(0)
  }

  function tick(now: number) {
    if (start.current === null) return
    const p = Math.min(1, (now - start.current) / HOLD_MS)
    setProgress(p)
    if (p >= 1) {
      stop()
      onConfirm()
      return
    }
    raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => stop(), [])

  return (
    <button
      className="hold"
      aria-label={label}
      title={`${label} (mantén presionado)`}
      disabled={disabled}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = performance.now()
        raf.current = requestAnimationFrame(tick)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      style={{ ['--p' as string]: progress }}
    >
      {children}
    </button>
  )
}
