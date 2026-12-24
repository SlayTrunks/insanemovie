const cache = new Map()
const hints = new Map()

export function getCached(path) {
  return cache.get(path)
}

export function rememberTitle(id, title) {
  if (id != null && title) hints.set(String(id), title)
}

export function getTitleHint(id) {
  return hints.get(String(id)) || ''
}

export async function fetchTmdb(path, { signal } = {}) {
  if (cache.has(path)) return cache.get(path)

  const origin = typeof window === 'undefined'
    ? (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')
    : ''
  const response = await fetch(`${origin}/api/tmdb${path}`, { signal })

  if (!response.ok) throw new Error(`TMDB ${response.status}`)
  const data = await response.json()
  cache.set(path, data)
  if (data?.id != null) rememberTitle(data.id, data.title || data.name)
  return data
}
