'use client'
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Navbar from '@/components/Navbar'
import MediaCard from '@/components/MediaCard'
import { SkeletonGrid } from '@/components/Skeleton'
import ErrorState from '@/components/ErrorState'
import { fetchTmdb } from '@/lib/tmdb'

export default function CalendarPage() {
  const [movies, setMovies] = useState([])
  const [tv, setTv] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      fetchTmdb('/movie/upcoming?language=en-US&region=US', { signal: controller.signal }),
      fetchTmdb('/tv/on_the_air?language=en-US', { signal: controller.signal }),
    ])
      .then(([m, t]) => {
        setMovies((m.results || []).filter((x) => x.release_date))
        setTv((t.results || []).filter((x) => x.first_air_date || x.air_date))
        setLoading(false)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') { setError('Could not load the calendar.'); setLoading(false) }
      })
    return () => controller.abort()
  }, [])

  const groups = useMemo(() => {
    const map = new Map()
    const add = (item, dateStr, type) => {
      if (!dateStr) return
      const date = dateStr.slice(0, 10)
      if (!map.has(date)) map.set(date, [])
      map.get(date).push({ item, type })
    }
    if (filter !== 'tv') movies.forEach((m) => add(m, m.release_date, 'movie'))
    if (filter !== 'movie') tv.forEach((t) => add(t, t.first_air_date || t.air_date, 'tv'))
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [movies, tv, filter])

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">What is coming up</div>
            <h1 className="section-title">Release calendar</h1>
          </div>
          <Link href="/browse" className="section-link">Browse catalog →</Link>
        </div>

        <div className="library-tabs">
          {[['all', 'Everything'], ['movie', 'Movies'], ['tv', 'TV series']].map(([key, label]) => (
            <button key={key} type="button" className={`chip ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>

        {error ? <ErrorState message={error} /> : loading ? <SkeletonGrid count={8} /> : (
          groups.map(([date, entries]) => (
            <section key={date} className="calendar-group">
              <div className="calendar-date">
                {new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
              <div className="media-grid">
                {entries.map(({ item, type }) => <MediaCard key={`${type}:${item.id}`} item={item} type={type} />)}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  )
}
