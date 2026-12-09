import type { Channel } from './api'

// Favoritos guardados en el navegador. Solo guardamos lo necesario para sintonizar y mostrar.
export interface Favorite {
  uri: string
  title: string
  dispNum: string | null
}

const KEY = 'favorites'

export function loadFavorites(): Favorite[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((f) => typeof f?.uri === 'string') : []
  } catch {
    return []
  }
}

export function saveFavorites(list: Favorite[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
}

export function toFavorite(c: Channel): Favorite {
  return { uri: c.uri, title: c.title, dispNum: c.dispNum }
}
