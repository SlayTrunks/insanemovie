const KEY = 'im-library'
const CHANGE_EVENT = 'im-library-change'

const empty = () => ({ watchlist: {}, favorites: {}, ratings: {}, history: {}, watchedEpisodes: {}, recentSearches: [] })

export function readLibrary() {
  if (typeof window === 'undefined') return empty()
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '{}')
    return {
      watchlist: parsed.watchlist || {},
      favorites: parsed.favorites || {},
      ratings: parsed.ratings || {},
      history: parsed.history || {},
      watchedEpisodes: parsed.watchedEpisodes || {},
      recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches : [],
    }
  } catch {
    return empty()
  }
}

function writeLibrary(data) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data))
    window.dispatchEvent(new Event(CHANGE_EVENT))
  } catch {
    // ignore storage errors
  }
}

export const libraryKey = (type, id) => `${type}:${id}`

export function onLibraryChange(callback) {
  if (typeof window === 'undefined') return () => {}
  const handler = () => callback(readLibrary())
  window.addEventListener(CHANGE_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}

export function hasItem(list, type, id) {
  return Boolean(readLibrary()[list]?.[libraryKey(type, id)])
}

export function toggleItem(list, type, id, meta = {}) {
  if (!['watchlist', 'favorites'].includes(list)) return false
  const data = readLibrary()
  const key = libraryKey(type, id)
  if (data[list][key]) {
    delete data[list][key]
    writeLibrary(data)
    return false
  }
  data[list][key] = {
    type,
    id,
    title: meta.title || '',
    poster: meta.poster || null,
    backdrop: meta.backdrop || null,
    year: meta.year || null,
    rating: meta.rating || null,
    genres: meta.genres || [],
    addedAt: Date.now(),
  }
  writeLibrary(data)
  return true
}

export function setRating(type, id, score, meta = {}) {
  const data = readLibrary()
  const key = libraryKey(type, id)
  if (score <= 0) delete data.ratings[key]
  else data.ratings[key] = { type, id, score, title: meta.title || '', poster: meta.poster || null, ratedAt: Date.now() }
  writeLibrary(data)
}

export function addHistory(type, id, meta = {}) {
  const data = readLibrary()
  data.history[libraryKey(type, id)] = {
    type,
    id,
    title: meta.title || '',
    poster: meta.poster || null,
    genres: meta.genres || [],
    runtime: Number(meta.runtime) || 0,
    vote_average: Number(meta.vote_average) || 0,
    release_date: meta.release_date || null,
    first_air_date: meta.first_air_date || null,
    year: meta.year || null,
    original_language: meta.original_language || null,
    origin_country: meta.origin_country || [],
    director: meta.director || null,
    watchedAt: Date.now(),
    plays: (data.history[libraryKey(type, id)]?.plays || 0) + 1,
  }
  writeLibrary(data)
}

export function markEpisodeWatched(type, id, season, episode) {
  const data = readLibrary()
  const key = `${type}:${id}:${season}:${episode}`
  if (data.watchedEpisodes[key]) return
  data.watchedEpisodes[key] = Date.now()
  writeLibrary(data)
}

export function removeHistory(type, id) {
  const data = readLibrary()
  delete data.history[libraryKey(type, id)]
  writeLibrary(data)
}

export function addRecentSearch(query) {
  const q = String(query || '').trim()
  if (!q) return
  const data = readLibrary()
  data.recentSearches = [q, ...data.recentSearches.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8)
  writeLibrary(data)
}

export function clearRecentSearches() {
  const data = readLibrary()
  data.recentSearches = []
  writeLibrary(data)
}

export function getTasteGenres() {
  const data = readLibrary()
  const counts = new Map()
  const collect = (entries) => {
    Object.values(entries || {}).forEach((item) => {
      (item.genres || []).forEach((g) => {
        const id = typeof g === 'object' ? g.id : g
        if (id != null) counts.set(id, (counts.get(id) || 0) + 1)
      })
    })
  }
  collect(data.history)
  collect(data.favorites)
  collect(data.watchlist)
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id]) => id)
}
