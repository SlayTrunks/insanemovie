import { tmdbServer } from '@/lib/tmdbServer'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export default async function sitemap() {
  const staticRoutes = ['', '/browse', '/calendar', '/mylist'].map((p) => ({
    url: `${BASE}${p}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: p ? 0.6 : 1,
  }))

  const [movies, tv] = await Promise.all([
    tmdbServer('/trending/movie/week?language=en-US'),
    tmdbServer('/trending/tv/week?language=en-US'),
  ])

  const dynamic = [
    ...(movies?.results || []).slice(0, 30).map((m) => ({
      url: `${BASE}/details/${m.id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    })),
    ...(tv?.results || []).slice(0, 30).map((t) => ({
      url: `${BASE}/tv/${t.id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    })),
  ]

  return [...staticRoutes, ...dynamic]
}
