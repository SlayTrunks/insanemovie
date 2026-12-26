'use client'
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { onLibraryChange, readLibrary } from '@/lib/watchlist'
import { fetchTmdb } from '@/lib/tmdb'

export default function StatsPage() {
  const [lib, setLib] = useState({ watchlist: {}, favorites: {}, ratings: {}, history: {}, watchedEpisodes: {} })
  const [genreNames, setGenreNames] = useState({})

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

  const stats = useMemo(() => {
    const history = Object.values(lib.history || {})
    const ratings = Object.values(lib.ratings || {})
    const episodes = Object.keys(lib.watchedEpisodes || {}).length
    const genreCounts = new Map()
    history.forEach((item) => (item.genres || []).forEach((g) => {
      const id = typeof g === 'object' ? g.id : g
      if (id != null) genreCounts.set(id, (genreCounts.get(id) || 0) + 1)
    }))
    const topGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
    const avgRating = ratings.length ? (ratings.reduce((s, r) => s + (Number(r.score) || 0), 0) / ratings.length).toFixed(1) : '—'
    const movieCount = history.filter((h) => h.type === 'movie').length
    const tvCount = history.filter((h) => h.type === 'tv').length
    return { history: history.length, ratings: ratings.length, episodes, topGenres, avgRating, movieCount, tvCount,
      watchlist: Object.keys(lib.watchlist || {}).length, favorites: Object.keys(lib.favorites || {}).length }
  }, [lib])

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Your local profile</div>
            <h1 className="section-title">My stats</h1>
            <p className="section-subtitle">Based on what you’ve saved, rated, and watched on this device.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/taste" className="section-link">Taste DNA →</Link>
            <Link href="/mylist" className="section-link">Open My List →</Link>
          </div>
        </div>

        <div className="stats-grid">
          {[
            ['Titles in history', stats.history],
            ['Movies watched', stats.movieCount],
            ['Series watched', stats.tvCount],
            ['Episodes finished', stats.episodes],
            ['My List', stats.watchlist],
            ['Favorites', stats.favorites],
            ['Ratings given', stats.ratings],
            ['Average rating', stats.avgRating],
          ].map(([label, value]) => (
            <div key={label} className="panel stat-card">
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>

        <section className="details-section">
          <div className="section-head"><h2 className="section-title" style={{ fontSize: 24 }}>Top genres</h2></div>
          {stats.topGenres.length ? (
            <div className="taste-row">
              {stats.topGenres.map(([id, count]) => (
                <Link key={id} href={`/browse?type=movie&genre=${id}`} className="chip active">
                  {genreNames[id] || `Genre ${id}`} · {count}
                </Link>
              ))}
            </div>
          ) : (
            <div className="panel empty-state">Watch or save a few titles and your taste profile will show up here.</div>
          )}
        </section>
      </main>
    </div>
  )
}
