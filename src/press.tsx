import { useEffect, useRef } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'

// Vibración corta si el dispositivo la soporta (guía, sección 3: «Respuesta al toque»).
export function haptic(pattern: number | number[] = 10) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern)
}

// La orden sale en pointerdown, no al soltar: en un control, 100 ms de espera se notan.
// Enter y Espacio también disparan, para el teclado.
export function pressProps(fn: () => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return
      haptic()
      fn()
    },
    onKeyDown: (e: KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault()
        haptic()
        fn()
      }
    },
  }
}

interface RepeatProps {
  fn: () => void
  className?: string
  'aria-label': string
  children: ReactNode
}

// Botón que repite su acción al mantenerlo: primero a los 400 ms, luego cada 100 ms.
export function RepeatButton({ fn, className, children, ...aria }: RepeatProps) {
  const fnRef = useRef(fn)
  const delay = useRef<number | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    fnRef.current = fn
  })

  function stop() {
    if (delay.current !== null) window.clearTimeout(delay.current)
    if (timer.current !== null) window.clearInterval(timer.current)
    delay.current = null
    timer.current = null
  }

  useEffect(() => stop, [])

  return (
    <button
      className={className}
      aria-label={aria['aria-label']}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        haptic()
        fnRef.current()
        delay.current = window.setTimeout(() => {
          timer.current = window.setInterval(() => fnRef.current(), 100)
        }, 400)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          haptic()
          fnRef.current()
        }
      }}
    >
      {children}
    </button>
  )
}
