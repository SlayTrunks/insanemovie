'use client'
import React, { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import MediaCard from '@/components/MediaCard'
import Navbar from '@/components/Navbar'
import ErrorState from '@/components/ErrorState'
import { SkeletonGrid } from '@/components/Skeleton'
import { fetchTmdb } from '@/lib/tmdb'

const Q = '?language=en-US'
const YEARS = ['', '2026', '2025', '2024', '2023', '2022', '2020', '2010']
const RUNTIMES = [
  { value: '', label: 'Any runtime' },
  { value: 'lte:90', label: 'Under 90 min' },
  { value: '90..120', label: '90–120 min' },
  { value: 'gte:120', label: 'Over 120 min' },
]

const MOODS = [
  { id: 'feelgood', label: 'Feel-good', type: 'movie', genre: '35,10751', sort: 'vote_average.desc', note: 'Comedies & family picks with strong ratings' },
  { id: 'mindbending', label: 'Mind-bending', type: 'movie', genre: '9648,878,53', sort: 'vote_average.desc', note: 'Mystery, sci-fi and thrillers' },
  { id: 'scifi', label: 'Sci-fi worlds', type: 'movie', genre: '878', sort: 'popularity.desc', note: 'Big ideas and new worlds' },
  { id: 'action', label: 'Action rush', type: 'movie', genre: '28', sort: 'popularity.desc', note: 'High-energy action' },
  { id: 'romance', label: 'Date night', type: 'movie', genre: '10749', sort: 'popularity.desc', note: 'Romance picks' },
  { id: 'horror', label: 'Late-night horror', type: 'movie', genre: '27', sort: 'popularity.desc', note: 'Scary and suspenseful' },
  { id: 'short', label: 'Under 100 min', type: 'movie', genre: '', sort: 'vote_average.desc', runtime: 'lte:100', note: 'Quick watches' },
  { id: 'gems', label: 'Hidden gems', type: 'movie', genre: '', sort: 'vote_average.desc', minVotes: 200, maxVotes: 2000, note: 'Highly rated but less mainstream' },
  { id: 'family', label: 'Family night', type: 'movie', genre: '10751,16', sort: 'popularity.desc', note: 'For everyone' },
  { id: 'binge', label: 'Binge-worthy series', type: 'tv', genre: '', sort: 'popularity.desc', note: 'Popular TV to sink into' },
]

function BrowseContent() {
  const router = useRouter()
  const params = useSearchParams()
  const initialMood = MOODS.find((m) => m.id === params.get('mood')) || null
  const [mood, setMood] = useState(initialMood?.id || '')
  const [type, setType] = useState(params.get('type') === 'tv' ? 'tv' : (initialMood?.type || 'movie'))
  const [genre, setGenre] = useState(params.get('genre') || initialMood?.genre || '')
  const [sort, setSort] = useState(params.get('sort') || initialMood?.sort || 'popularity.desc')
  const [year, setYear] = useState(params.get('year') || '')
  const [runtime, setRuntime] = useState(initialMood?.runtime || '')
  const [language, setLanguage] = useState('')
  const [voteCountCap, setVoteCountCap] = useState(initialMood?.maxVotes || null)
  const [minVotes, setMinVotes] = useState(initialMood?.minVotes || null)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [genres, setGenres] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchTmdb(`/genre/${type}/list${Q}`)
      .then((d) => setGenres(d.genres || []))
      .catch(() => setGenres([]))
  }, [type])

  const buildPath = useCallback((nextPage) => {
    const q = new URLSearchParams({ language: 'en-US', sort_by: sort, page: String(nextPage) })
    if (genre) q.set('with_genres', genre)
    if (year) {
      if (type === 'movie') q.set('primary_release_year', year)
      else q.set('first_air_date_year', year)
    }
    if (sort === 'vote_average.desc' && !q.has('vote_count.gte')) q.set('vote_count.gte', String(minVotes || 300))
    if (minVotes && sort !== 'vote_average.desc') q.set('vote_count.gte', String(minVotes))
    if (voteCountCap) q.set('vote_count.lte', String(voteCountCap))
    if (type === 'movie') {
      if (runtime) {
        if (runtime.startsWith('lte:')) q.set('with_runtime.lte', runtime.split(':')[1])
        else if (runtime.startsWith('gte:')) q.set('with_runtime.gte', runtime.split(':')[1])
        else {
          const [min, max] = runtime.split('..')
          q.set('with_runtime.gte', min)
          q.set('with_runtime.lte', max)
        }
      }
      if (language) q.set('with_original_language', language)
    }
    return `/discover/${type}?${q.toString()}`
  }, [type, genre, sort, year, runtime, language, minVotes, voteCountCap])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setPage(1)
    fetchTmdb(buildPath(1), { signal: controller.signal })
      .then((data) => {
        setItems(data.results || [])
        setTotalPages(Math.min(data.total_pages || 1, 20))
        setLoading(false)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError('Could not load titles.')
          setLoading(false)
        }
      })
    return () => controller.abort()
  }, [buildPath])

  const loadMore = async () => {
    if (loadingMore || page >= totalPages) return
    setLoadingMore(true)
    try {
      const data = await fetchTmdb(buildPath(page + 1))
      setItems((prev) => [...prev, ...(data.results || [])])
      setPage((p) => p + 1)
      setTotalPages(Math.min(data.total_pages || 1, 20))
    } catch {
      setError('Could not load more titles.')
    } finally {
      setLoadingMore(false)
    }
  }

  const applyMood = (nextMood) => {
    if (!nextMood || mood === nextMood.id) {
      setMood('')
      setVoteCountCap(null)
      setMinVotes(null)
      return
    }
    setMood(nextMood.id)
    setType(nextMood.type)
    setGenre(nextMood.genre || '')
    setSort(nextMood.sort || 'popularity.desc')
    setRuntime(nextMood.runtime || '')
    setYear('')
    setLanguage('')
    setVoteCountCap(nextMood.maxVotes || null)
    setMinVotes(nextMood.minVotes || null)
    router.replace(`/browse?type=${nextMood.type}&mood=${nextMood.id}`, { scroll: false })
  }

  const switchType = (next) => {
    setType(next)
    setGenre('')
    setRuntime('')
    setSort('popularity.desc')
    setMood('')
    setVoteCountCap(null)
    setMinVotes(null)
    router.replace(`/browse?type=${next}`, { scroll: false })
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Explore the catalog</div>
            <h1 className="section-title">Browse &amp; discover</h1>
          </div>
          <Link href="/calendar" className="section-link">Release calendar →</Link>
        </div>

        <div className="panel browse-controls">
          <div className="filter-row">
            <span className="filter-label">Mood</span>
            <button type="button" className={`chip ${!mood ? 'active' : ''}`} onClick={() => applyMood(null)}>All</button>
            {MOODS.map((m) => (
              <button key={m.id} type="button" className={`chip ${mood === m.id ? 'active' : ''}`} onClick={() => applyMood(m)} title={m.note}>
                {m.label}
              </button>
            ))}
          </div>

          <div className="filter-row">
            <span className="filter-label">Type</span>
            <button type="button" className={`chip ${type === 'movie' ? 'active' : ''}`} onClick={() => switchType('movie')}>Movies</button>
            <button type="button" className={`chip ${type === 'tv' ? 'active' : ''}`} onClick={() => switchType('tv')}>TV Series</button>
          </div>

          <div className="filter-row">
            <span className="filter-label">Genre</span>
            <button type="button" className={`chip ${!genre ? 'active' : ''}`} onClick={() => { setGenre(''); setMood(''); }}>All</button>
            {genres.slice(0, 14).map((g) => (
              <button key={g.id} type="button" className={`chip ${genre === String(g.id) ? 'active' : ''}`} onClick={() => { setGenre(String(g.id)); setMood(''); }}>
                {g.name}
              </button>
            ))}
          </div>

          <div className="filter-row">
            <span className="filter-label">Refine</span>
            <div className="browse-selects">
              <select className="select-input" value={sort} onChange={(e) => { setSort(e.target.value); setMood(''); }} aria-label="Sort by">
                <option value="popularity.desc">Most popular</option>
                <option value="vote_average.desc">Highest rated</option>
                <option value={type === 'movie' ? 'primary_release_date.desc' : 'first_air_date.desc'}>Newest first</option>
                <option value={type === 'movie' ? 'release_date.asc' : 'first_air_date.asc'}>Oldest first</option>
                {type === 'movie' && <option value="revenue.desc">Highest grossing</option>}
              </select>
              <select className="select-input" value={year} onChange={(e) => { setYear(e.target.value); setMood(''); }} aria-label="Year">
                <option value="">Any year</option>
                {YEARS.filter(Boolean).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
              {type === 'movie' && (
                <>
                  <select className="select-input" value={runtime} onChange={(e) => { setRuntime(e.target.value); setMood(''); }} aria-label="Runtime">
                    {RUNTIMES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  <select className="select-input" value={language} onChange={(e) => { setLanguage(e.target.value); setMood(''); }} aria-label="Language">
                    <option value="">Any language</option>
                    <option value="en">English</option>
                    <option value="ko">Korean</option>
                    <option value="ja">Japanese</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="hi">Hindi</option>
                  </select>
                </>
              )}
            </div>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => setSort((s) => `${s}`)} />
        ) : loading ? (
          <SkeletonGrid count={12} />
        ) : items.length === 0 ? (
          <div className="panel empty-state">No titles match these filters. Try widening your search.</div>
        ) : (
          <>
            <div className="media-grid">
              {items.map((item) => <MediaCard key={item.id} item={item} type={type} />)}
            </div>
            {page < totalPages && (
              <div className="load-more-wrap">
                <button type="button" className="secondary-btn" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? 'Loading...' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<div className="page-shell"><Navbar /><main className="content-wrap"><SkeletonGrid count={12} /></main></div>}>
      <BrowseContent />
    </Suspense>
  )
}
