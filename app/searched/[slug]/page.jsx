'use client'
import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import ErrorState from '@/components/ErrorState'
import { SkeletonList } from '@/components/Skeleton'
import { fetchTmdb, rememberTitle } from '@/lib/tmdb'
import { addRecentSearch, readLibrary } from '@/lib/watchlist'

const filterResults = (data) => (data?.results || []).filter((item) => ['movie', 'tv', 'person'].includes(item.media_type))
const getYear = (item) => {
  const date = item.first_air_date || item.release_date
  return date ? String(date).slice(0, 4) : '—'
}

const Page = ({ params }) => {
  const query = decodeURIComponent(params.slug || '')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('relevance')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [recent, setRecent] = useState([])

  const buildPath = (nextPage) =>
    `/search/multi?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=${nextPage}`

  useEffect(() => {
    addRecentSearch(query)
    setRecent((readLibrary().recentSearches || []).filter((x) => x.toLowerCase() !== query.toLowerCase()))
  }, [query])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setPage(1)
    fetchTmdb(`/search/multi?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`, { signal: controller.signal })
      .then((data) => {
        setResults(filterResults(data))
        setTotalPages(Math.min(data.total_pages || 1, 10))
        setLoading(false)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') { setError('Search failed. Please try again.'); setLoading(false) }
      })
    return () => controller.abort()
  }, [query])

  const loadMore = async () => {
    if (loadingMore || page >= totalPages) return
    setLoadingMore(true)
    try {
      const data = await fetchTmdb(buildPath(page + 1))
      setResults((prev) => [...prev, ...filterResults(data)])
      setPage((p) => p + 1)
    } catch {
      setError('Could not load more results.')
    } finally {
      setLoadingMore(false)
    }
  }

  const visible = results
    .filter((item) => type === 'all' || item.media_type === (type === 'tv' ? 'tv' : 'movie'))
    .sort((a, b) => {
      if (sort === 'popularity') return (b.popularity || 0) - (a.popularity || 0)
      if (sort === 'rating') return (b.vote_average || 0) - (a.vote_average || 0)
      if (sort === 'newest') return getYear(b) - getYear(a)
      return 0
    })

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap search-page">
        <div className="section-head">
          <div>
            <div className="eyebrow">Search results</div>
            <h1 className="section-title">Results for &ldquo;{query}&rdquo;</h1>
            <p className="section-subtitle">{loading ? 'Searching...' : `${results.length} result${results.length === 1 ? '' : 's'} found`}</p>
          </div>
        </div>

        <div className="search-filters">
          {[['all', 'All'], ['movie', 'Movies'], ['tv', 'TV Series']].map(([key, label]) => (
            <button key={key} type="button" className={`chip ${type === key ? 'active' : ''}`} onClick={() => setType(key)}>{label}</button>
          ))}
          <select className="select-input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort results" style={{ marginLeft: 'auto' }}>
            <option value="relevance">Relevance</option>
            <option value="popularity">Popularity</option>
            <option value="rating">Highest rated</option>
            <option value="newest">Newest first</option>
          </select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={() => setSort((s) => s)} />
        ) : loading ? (
          <SkeletonList count={5} />
        ) : visible.length === 0 ? (
          <div className="panel empty-state">No results found for &ldquo;{query}&rdquo;. Try a different title or spelling.</div>
        ) : (
          <>
            <div className="search-list">
              {visible.map((item) => {
                const title = item.title || item.name
                const href = item.media_type === 'tv' ? `/tv/${item.id}` : item.media_type === 'person' ? `/person/${item.id}` : `/details/${item.id}`
                const poster = item.poster_path || item.profile_path
                return (
                  <article key={`${item.media_type}-${item.id}`} className="panel search-card">
                    {poster ? (
                      <Image
                        className="search-poster"
                        src={`https://image.tmdb.org/t/p/w342${poster}`}
                        alt={title || 'Poster'}
                        width={110}
                        height={165}
                        loading="lazy"
                      />
                    ) : (
                      <div className="search-poster" style={{ display: 'grid', placeItems: 'center', color: '#9aa8bc', fontSize: 13 }}>No image</div>
                    )}
                    <div className="search-body">
                      <span className="search-type">{item.media_type === 'tv' ? 'TV Series' : item.media_type === 'movie' ? 'Movie' : 'Person'}</span>
                      <h2>{title}</h2>
                      <div className="search-meta">
                        {getYear(item)}{item.vote_average ? ` · ★ ${item.vote_average.toFixed(1)}` : ''}
                      </div>
                      {(item.overview || item.known_for_department) && (
                        <p>
                          {item.overview
                            ? `${item.overview.slice(0, 220)}${item.overview.length > 220 ? '…' : ''}`
                            : `Known for ${item.known_for_department}`}
                        </p>
                      )}
                      <Link className="text-link" href={href} onClick={() => rememberTitle(item.id, title)}>View details →</Link>
                    </div>
                  </article>
                )
              })}
            </div>
            {page < totalPages && (
              <div className="load-more-wrap">
                <button type="button" className="secondary-btn" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? 'Loading...' : 'Load more results'}
                </button>
              </div>
            )}
          </>
        )}

        {recent.length > 0 && (
          <section className="home-row">
            <div className="section-head"><h2 className="section-title" style={{ fontSize: 18 }}>Recent searches</h2></div>
            <div className="taste-row">
              {recent.map((q) => <Link key={q} href={`/searched/${encodeURIComponent(q)}`} className="chip">{q}</Link>)}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default Page
