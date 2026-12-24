const KEY = 'im-continue'

export const continueKey = (type, id) => `${type}:${id}`

export function readContinue() {
  if (typeof window === 'undefined') return []
  try {
    const data = JSON.parse(window.localStorage.getItem(KEY) || '{}')
    return Object.values(data || {}).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
  } catch {
    return []
  }
}

export function getContinueEntry(type, id) {
  if (typeof window === 'undefined') return null
  try {
    const data = JSON.parse(window.localStorage.getItem(KEY) || '{}')
    return data[continueKey(type, id)] || null
  } catch {
    return null
  }
}

export function saveContinueEntry(entry) {
  if (typeof window === 'undefined') return
  try {
    const data = JSON.parse(window.localStorage.getItem(KEY) || '{}')
    data[continueKey(entry.type, entry.id)] = entry
    window.localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // ignore storage errors
  }
}

export function touchContinueEntry({ type, id, title, poster, season, episode }) {
  if (typeof window === 'undefined') return
  const existing = getContinueEntry(type, id)
  saveContinueEntry({
    type,
    id,
    title: title || existing?.title || (type === 'tv' ? 'TV Series' : 'Movie'),
    poster: poster || existing?.poster || null,
    season: season ?? existing?.season,
    episode: episode ?? existing?.episode,
    currentTime: existing?.currentTime || 0,
    duration: existing?.duration || 0,
    updatedAt: Date.now(),
  })
}

export function clearContinueEntry(type, id) {
  if (typeof window === 'undefined') return
  try {
    const data = JSON.parse(window.localStorage.getItem(KEY) || '{}')
    delete data[continueKey(type, id)]
    window.localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // ignore storage errors
  }
}
