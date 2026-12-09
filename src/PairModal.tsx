import { useState } from 'react'
import { confirmPairing, startPairing } from './api'
import { Otp } from './bencho/Otp'
import './bencho/Otp.css'

interface Props {
  onClose: () => void
  onMessage: (text: string, error: boolean) => void
}

// Vincula la app con la TV: la TV muestra un PIN de 4 dígitos y lo escribes aquí.
export function PairModal({ onClose, onMessage }: Props) {
  const [step, setStep] = useState<'idle' | 'waiting' | 'done'>('idle')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Cambiar la clave vuelve a montar el bloque del PIN, así se vacía tras un error.
  const [otpKey, setOtpKey] = useState(0)

  async function requestPin() {
    setBusy(true)
    setError(null)
    try {
      const r = await startPairing()
      if (r.paired) {
        setStep('done')
        onMessage('TV vinculada', false)
        return
      }
      setOtpKey((k) => k + 1)
      setStep('waiting')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo pedir el PIN')
    } finally {
      setBusy(false)
    }
  }

  // Se llama solo cuando están los 4 dígitos.
  async function confirm(pin: string) {
    setBusy(true)
    setError(null)
    try {
      await confirmPairing(pin)
      setStep('done')
      onMessage('TV vinculada', false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN incorrecto')
      setOtpKey((k) => k + 1)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Vincular TV" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Vincular TV</h2>
          <button className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <span className="material-symbols-rounded">close</span>
          </button>
        </header>

        {step === 'idle' && (
          <>
            <p className="muted">
              Úsalo solo si no tienes clave PSK. Al tocar el botón, la TV mostrará un PIN de 4 dígitos en pantalla.
            </p>
            <button className="wide-action" onClick={requestPin} disabled={busy}>
              <span className="material-symbols-rounded">pin</span>
              Pedir PIN a la TV
            </button>
          </>
        )}

        {step === 'waiting' && (
          <div className="pin-form">
            <p className="muted">Escribe el PIN que aparece en la TV. Dura poco en pantalla, así que escríbelo rápido.</p>
            <div className="otp-wrap">
              <Otp key={otpKey} length={4} onComplete={confirm} />
            </div>
            <button type="button" className="link-btn" onClick={requestPin} disabled={busy}>
              Pedir un PIN nuevo
            </button>
          </div>
        )}

        {step === 'done' && <p className="muted">Listo. Ya puedes controlar la TV desde esta app.</p>}
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  )
}
