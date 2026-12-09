// Estilos de diseño que se eligen con el deslizador de Ajustes.
export type DesignStyle = 'classic' | 'compact' | 'soft'

export const DESIGN_LABELS: Record<DesignStyle, string> = {
  classic: 'Clásico',
  compact: 'Compacto',
  soft: 'Suave',
}

// El deslizador va de 0 a 100: cada estilo ocupa un tercio.
export function sliderToDesign(v: number): DesignStyle {
  if (v < 34) return 'classic'
  if (v < 67) return 'compact'
  return 'soft'
}

export function designToSlider(d: DesignStyle): number {
  return d === 'classic' ? 16 : d === 'compact' ? 50 : 84
}

const KEY = 'design'

export function loadDesign(): DesignStyle {
  const saved = localStorage.getItem(KEY)
  return saved === 'compact' || saved === 'soft' ? saved : 'classic'
}

export function saveDesign(d: DesignStyle) {
  localStorage.setItem(KEY, d)
}
