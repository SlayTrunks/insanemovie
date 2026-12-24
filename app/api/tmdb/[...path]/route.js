import { NextResponse } from 'next/server'

// Server-only token: never shipped to the browser.
const TOKEN = process.env.TMDB_READ_ACCESS_TOKEN || 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIyN2U1MmVhNGY1ZWYzMTJmYzZiOTczMDZiZTJiMTAxNiIsInN1YiI6IjY1NjJiMGJjMzY3OWExMDk3NTI5MDU1MiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.hIZQCtyFpQbpvj2WfI4A74CsUtVl05xKPNkEpXll3Tw'

const ALLOWED = new Set(['movie', 'tv', 'trending', 'search', 'discover', 'person', 'genre', 'collection'])
const TTL = 10 * 60 * 1000
const cache = new Map()

export async function GET(request, { params }) {
  const segments = params.path || []
  if (!segments.length || !ALLOWED.has(segments[0])) {
    return NextResponse.json({ error: 'Invalid TMDB path' }, { status: 400 })
  }

  const query = new URL(request.url).search || ''
  const clean = segments.map((s) => encodeURIComponent(s)).join('/')
  const key = `/${clean}${query}`

  if (cache.size > 600) cache.clear()
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) {
    return NextResponse.json(hit.data, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800' },
    })
  }

  try {
    const response = await fetch(`https://api.themoviedb.org/3/${clean}${query}`, {
      headers: { Authorization: TOKEN, accept: 'application/json' },
      next: { revalidate: 600 },
    })
    if (!response.ok) {
      return NextResponse.json({ error: `TMDB ${response.status}` }, { status: response.status })
    }
    const data = await response.json()
    cache.set(key, { at: Date.now(), data })
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800' },
    })
  } catch {
    return NextResponse.json({ error: 'TMDB unavailable' }, { status: 502 })
  }
}
