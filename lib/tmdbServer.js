// Server-only TMDB access. Never import this from a client component.
export const TOKEN = process.env.TMDB_READ_ACCESS_TOKEN || 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIyN2U1MmVhNGY1ZWYzMTJmYzZiOTczMDZiZTJiMTAxNiIsInN1YiI6IjY1NjJiMGJjMzY3OWExMDk3NTI5MDU1MiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.hIZQCtyFpQbpvj2WfI4A74CsUtVl05xKPNkEpXll3Tw'

export const IMG_BASE = 'https://image.tmdb.org/t/p'

export async function tmdbServer(path) {
  try {
    const response = await fetch(`https://api.themoviedb.org/3${path}`, {
      headers: { Authorization: TOKEN, accept: 'application/json' },
      next: { revalidate: 600 },
    })
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

export const imgUrl = (path, size = 'w500') => (path ? `${IMG_BASE}/${size}${path}` : null)
