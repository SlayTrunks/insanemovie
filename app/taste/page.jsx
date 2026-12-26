'use client'
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import MediaCard from '@/components/MediaCard'
import { SkeletonGrid } from '@/components/Skeleton'
import { onLibraryChange, readLibrary } from '@/lib/watchlist'
import { fetchTmdb } from '@/lib/tmdb'

const ARCHETYPES = [
  { ids: [878], name: 'Future Dreamer', note: 'Sci-fi worlds and big what-ifs.' },
  { ids: [27], name: 'Midnight Thrill-Seeker', note: 'Tense, dark, and a little risky.' },
  { ids: [35], name: 'Good-Time Viewer', note: 'Comedy is your comfort food.' },
  { ids: [53, 9648], name: 'Plot-Twist Hunter', note: 'You live for the reveal.' },
  { ids: [28], name: 'Action Junkie', note: 'Big stunts, bigger stakes.' },
  { ids: [10749], name: 'Soft-Hearted Romantic', note: 'Love stories are your lane.' },
  { ids: [18], name: 'Drama Devotee', note: 'Character-driven stories with weight.' },
  { ids: [16], name: 'Animated At Heart', note: 'Hand-drawn worlds and family adventures.' },
  { ids: [12], name: 'Wanderlust Viewer', note: 'Adventures in places that feel bigger than life.' },
]

export default function TastePage() {
  const [lib, setLib] = useState({ watchlist: {}, favorites: {}, ratings: {}, history: {}, watchedEpisodes: {} })
  const [genreNames, setGenreNames] = useState({})
  const [sweetSpot, setSweetSpot] = useState([])
  const [outside, setOutside] = useState([])
  const [loadingRecs, setLoadingRecs] = useState(true)

  useEffect(() => {
    const sync = () => setLib(readLibrary())
    sync()
    return onLibraryChange(sync)
  }, [])

  useEffect(() => {
    Promise.allSettled([fetchTmdb('/genre/movie/list?language=en-US'), fetchTmdb('/genre/tv/list?language=en-US')])
      .then(([m, t]) => {
        const map = {}
        ;[...(m.status === 'fulfilled' ? m.value.genres || [] : []), ...(t.status === 'fulfilled' ? t.value.genres || [] : [])]
          .forEach((g) => { map[g.id] = g.name })
        setGenreNames(map)
      }).catch(() => {})
  }, [])

  const profile = useMemo(() => {
    const counts = new Map()
    const addGenres = (entries, weight) => Object.values(entries || {}).forEach((item) => {
      (item.genres || []).forEach((g) => {
        const id = typeof g === 'object' ? g.id : g
        if (id != null) counts.set(id, (counts.get(id) || 0) + weight)
      })
    })
    addGenres(lib.history, 2)
    addGenres(lib.favorites, 3)
    addGenres(lib.watchlist, 1.5)
    Object.values(lib.ratings || {}).forEach((r) => {
      (r.genres || []).forEach((g) => {
        const id = typeof g === 'object' ? g.id : g
        if (id != null) counts.set(id, (counts.get(id) || 0) + (Number(r.score) || 1) * 1.5)
      })
    })
    const genres = [...counts.entries()].sort((a, b) => b[1] - a[1])
    const total = genres.reduce((s, [, w]) => s + w, 0)

    const history = Object.values(lib.history || {})
    const scores = Object.values(lib.ratings || {}).map((r) => Number(r.score) || 0).filter(Boolean)
    const avgUserRating = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '—'
    const runtimes = history.map((h) => Number(h.runtime) || 0).filter(Boolean)
    const avgRuntime = runtimes.length ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length) : 0
    const years = history.map((h) => Number(h.year || (h.release_date || h.first_air_date || '').slice(0, 4)) || 0).filter((y) => y >= 1900)
    const decades = new Map()
    years.forEach((y) => { const d = Math.floor(y / 10) * 10; decades.set(d, (decades.get(d) || 0) + 1) })
    const decadeList = [...decades.entries()].sort((a, b) => a[0] - b[0])
    const dominantDecade = [...decades.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null

    const directors = new Map()
    history.forEach((h) => { if (h.director) directors.set(h.director, (directors.get(h.director) || 0) + 1) })
    const topDirectors = [...directors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)

    const nonEnglish = history.filter((h) => h.original_language && h.original_language !== 'en').length
    const avgTmdbRating = history.length
      ? (history.reduce((s, h) => s + (Number(h.vote_average) || 0), 0) / history.length).toFixed(1)
      : '—'

    let best = { name: 'Curious Explorer', note: 'Your taste is too eclectic to box in.' }, bestScore = 0
    const genreScore = new Map(genres)
    for (const a of ARCHETYPES) {
      const s = a.ids.reduce((sum, id) => sum + (genreScore.get(id) || 0), 0)
      if (s > bestScore) { bestScore = s; best = a }
    }

    const traits = []
    if (genres.length) traits.push(`${genres.length} distinct genres in your profile`)
    if (avgRuntime) traits.push(avgRuntime < 100 ? 'Prefers tight, under-100-minute runs' : avgRuntime > 130 ? 'Doesn’t mind an epic runtime' : 'Likes a balanced ~2-hour watch')
    if (dominantDecade) traits.push(`Comfort zone: the ${dominantDecade}s`)
    if (nonEnglish > 0) traits.push(`${Math.round((nonEnglish / history.length) * 100)}% non-English picks`)
    if (avgTmdbRating !== '—' && Number(avgTmdbRating) >= 7.5) traits.push('Gravitates toward acclaimed titles')
    if (topDirectors.length) traits.push(`Repeats directors like ${topDirectors[0][0]}`)

    return { genres, total, archetype: best, history, avgUserRating, avgRuntime, avgTmdbRating, decadeList, dominantDecade, topDirectors, traits }
  }, [lib])

  const topKey = profile.genres.slice(0, 3).map(([id]) => id).join(',')
  const excludedKey = [...Object.keys(lib.history || {}), ...Object.keys(lib.watchlist || {})]
    .map((k) => k.replace(/^(movie|tv):/, '')).slice(0, 100).join(',')

  useEffect(() => {
    if (!Object.keys(genreNames).length) return
    let active = true
    setLoadingRecs(true)
    const top = topKey ? topKey.split(',').map(Number) : []
    const allIds = Object.keys(genreNames).map(Number)
    const bubble = new Set(top)
    const outside = allIds.filter((id) => !bubble.has(id)).slice(0, 5)

    const requests = []
    if (top.length >= 2) {
      requests.push(fetchTmdb(`/discover/movie?language=en-US&with_genres=${top[0]},${top[1]}&sort_by=vote_average.desc&vote_count.gte=300`)
        .then((d) => (d.results || []).slice(0, 8)).catch(() => []))
    } else {
      requests.push(Promise.resolve([]))
    }
    if (outside.length) {
      requests.push(fetchTmdb(`/discover/movie?language=en-US&with_genres=${outside.join(',')}&sort_by=vote_average.desc&vote_count.gte=500`)
        .then((d) => (d.results || []).slice(0, 8)).catch(() => []))
    } else {
      requests.push(Promise.resolve([]))
    }

    Promise.all(requests).then(([sweet, out]) => {
      if (!active) return
      const excluded = new Set(excludedKey.split(',').filter(Boolean))
      setSweetSpot(sweet.filter((x) => !excluded.has(String(x.id))).slice(0, 8))
      setOutside(out.filter((x) => !excluded.has(String(x.id))).slice(0, 8))
      setLoadingRecs(false)
    })
    return () => { active = false }
  }, [genreNames, topKey, excludedKey])

  const max = profile.genres[0]?.[1] || 1
  const maxDecade = Math.max(1, ...profile.decadeList.map(([, c]) => c))

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Your personal taste profile</div>
            <h1 className="section-title">Taste DNA</h1>
            <p className="section-subtitle">Weighted from your history, favorites, My List and ratings — stored only on this device.</p>
          </div>
          <Link href="/stats" className="section-link">My stats →</Link>
        </div>

        <div className="panel dna-panel">
          <div>
            <div className="eyebrow">Your watcher archetype</div>
            <h2 style={{ margin: '8px 0', fontSize: 30 }}>{profile.archetype.name}</h2>
            <p style={{ margin: 0, color: '#aebccf', fontSize: 14 }}>{profile.archetype.note}</p>
          </div>
          <div className="dna-metrics">
            <div><strong>{profile.genres.length}</strong><span>Genres</span></div>
            <div><strong>{profile.history.length}</strong><span>Titles opened</span></div>
            <div><strong>{profile.avgUserRating}</strong><span>Your avg rating</span></div>
            <div><strong>{profile.avgTmdbRating}</strong><span>Avg critic score</span></div>
          </div>
        </div>

        {profile.traits.length > 0 && (
          <div className="taste-row" style={{ marginBottom: 26 }}>
            {profile.traits.map((t) => <span key={t} className="chip active">{t}</span>)}
          </div>
        )}

        <div className="dna-columns">
          <section className="panel dna-block">
            <div className="eyebrow">Genre breakdown</div>
            <h2 className="section-title" style={{ fontSize: 20, marginBottom: 16 }}>What you gravitate toward</h2>
            {profile.genres.length ? (
              <div style={{ display: 'grid', gap: 12 }}>
                {profile.genres.slice(0, 10).map(([id, weight]) => (
                  <div key={id} className="dna-row">
                    <span className="dna-label">{genreNames[id] || `Genre ${id}`}</span>
                    <div className="dna-track"><div style={{ width: `${Math.max(6, (weight / max) * 100)}%` }} /></div>
                    <span className="dna-count">{Math.round(weight)}</span>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state" style={{ padding: 18 }}>Open a few titles or save to My List to build your DNA.</div>}
          </section>

          <section className="panel dna-block">
            <div className="eyebrow">Era &amp; filmmakers</div>
            <h2 className="section-title" style={{ fontSize: 20, marginBottom: 16 }}>When &amp; who you watch</h2>
            {profile.decadeList.length ? (
              <div style={{ display: 'grid', gap: 10, marginBottom: 22 }}>
                {profile.decadeList.map(([decade, count]) => (
                  <div key={decade} className="dna-row">
                    <span className="dna-label">{decade}s</span>
                    <div className="dna-track"><div style={{ width: `${Math.max(6, (count / maxDecade) * 100)}%`, background: 'linear-gradient(90deg, #7dd3c7, #8fb7ff)' }} /></div>
                    <span className="dna-count">{count}</span>
                  </div>
                ))}
              </div>
            ) : <p style={{ color: 'var(--muted)', fontSize: 13 }}>Decade spread appears once you&apos;ve opened a few titles.</p>}

            <div className="eyebrow" style={{ marginBottom: 10 }}>Directors you return to</div>
            {profile.topDirectors.length ? (
              <div className="taste-row">
                {profile.topDirectors.map(([name, count]) => (
                  <span key={name} className="chip">{name} · {count}</span>
                ))}
              </div>
            ) : <p style={{ color: 'var(--muted)', fontSize: 13 }}>No repeat directors yet.</p>}
          </section>
        </div>

        <section className="details-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">Right in your wheelhouse</div>
              <h2 className="section-title" style={{ fontSize: 22 }}>Your sweet spot</h2>
            </div>
          </div>
          {loadingRecs ? <SkeletonGrid count={8} /> : sweetSpot.length ? (
            <div className="media-grid">{sweetSpot.map((item) => <MediaCard key={item.id} item={item} type="movie" />)}</div>
          ) : <div className="panel empty-state">Open a few titles so we can learn your favorite genre combo.</div>}
        </section>

        <section className="details-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">Try something new</div>
              <h2 className="section-title" style={{ fontSize: 22 }}>Break your bubble</h2>
            </div>
          </div>
          {loadingRecs ? <SkeletonGrid count={8} /> : outside.length ? (
            <div className="media-grid">{outside.map((item) => <MediaCard key={item.id} item={item} type="movie" />)}</div>
          ) : <div className="panel empty-state">Taste picks appear once your profile has a few signals.</div>}
        </section>
      </main>
    </div>
  )
}
