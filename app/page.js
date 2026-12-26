'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FaArrowRight, FaPlay } from 'react-icons/fa'
import { FaShuffle } from 'react-icons/fa6'
import ErrorState from '@/components/ErrorState'
import MediaCard from '@/components/MediaCard'
import { SkeletonGrid } from '@/components/Skeleton'
import Navbar from '@/components/Navbar'
import { fetchTmdb, rememberTitle } from '@/lib/tmdb'
import { clearContinueEntry, readContinue } from '@/lib/continueWatching'
import { getTasteGenres, onLibraryChange, readLibrary } from '@/lib/watchlist'

const Q = '?language=en-US'
const COLLECTION_IDS = [86311, 10, 1241, 2344, 119, 645]

const pick = (results) => (Array.isArray(results) ? results : [])

export default function Home() {
  const router = useRouter()
  const [movies, setMovies] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)
  const [data, setData] = useState({})
  const [collections, setCollections] = useState([])
  const [continueItems, setContinueItems] = useState([])
  const [watchlist, setWatchlist] = useState([])
  const [recentSearches, setRecentSearches] = useState([])
  const [tasteGenres, setTasteGenres] = useState([])
  const [lastWatched, setLastWatched] = useState(null)
  const [ambientIndex, setAmbientIndex] = useState(0)

  useEffect(() => {
    const sync = () => {
      const lib = readLibrary()
      setContinueItems(readContinue())
      setWatchlist(Object.values(lib.watchlist || {}).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)))
      setRecentSearches(lib.recentSearches || [])
      setTasteGenres(getTasteGenres())
      const history = Object.values(lib.history || {}).sort((a, b) => (b.watchedAt || 0) - (a.watchedAt || 0))
      setLastWatched(history[0] || null)
    }
    sync()
    return onLibraryChange(sync)
  }, [])

  const tasteKey = tasteGenres.join(',')
  const watchedKey = lastWatched ? `${lastWatched.type}:${lastWatched.id}` : ''

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    const taste = tasteKey ? tasteKey.split(',') : []
    const watched = watchedKey ? watchedKey.split(':') : null

    const load = async () => {
      setError(null)
      try {
        const paths = [
          `/trending/movie/day${Q}`,
          `/trending/tv/day${Q}`,
          `/trending/person/day${Q}`,
          `/trending/movie/week${Q}`,
          `/trending/tv/week${Q}`,
          `/movie/top_rated${Q}`,
          `/tv/top_rated${Q}`,
          `/movie/now_playing${Q}`,
          `/tv/on_the_air${Q}`,
          `/movie/upcoming${Q}`,
          `/discover/movie${Q}&sort_by=revenue.desc&vote_count.gte=1000`,
          ...COLLECTION_IDS.map((id) => `/collection/${id}${Q}`),
          ...(taste.length
            ? [`/discover/movie${Q}&with_genres=${taste.join(',')}&sort_by=popularity.desc`]
            : []),
          ...(watched
            ? [`/${watched[0]}/${watched[1]}/recommendations${Q}`]
            : []),
        ]
        const settled = await Promise.allSettled(paths.map((p) => fetchTmdb(p, { signal })))
        const values = settled.map((r) => (r.status === 'fulfilled' ? r.value : null))
        setData({
          trendMovieDay: pick(values[0]?.results),
          trendTvDay: pick(values[1]?.results),
          artists: pick(values[2]?.results),
          trendMovieWeek: pick(values[3]?.results),
          trendTvWeek: pick(values[4]?.results),
          topMovies: pick(values[5]?.results),
          topTv: pick(values[6]?.results),
          nowMovies: pick(values[7]?.results),
          onAirTv: pick(values[8]?.results),
          upcoming: pick(values[9]?.results),
          highestGrossing: pick(values[10]?.results),
          forYou: pick(values[COLLECTION_IDS.length + 11]?.results),
          becauseYouWatched: pick(values[COLLECTION_IDS.length + 11 + (taste.length ? 1 : 0)]?.results),
        })
        setCollections(
          values.slice(11, 11 + COLLECTION_IDS.length)
            .filter((c) => c && Array.isArray(c.parts) && c.parts.length >= 2)
        )
        setLoading(false)
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Could not load the catalog.')
          setLoading(false)
        }
      }
    }

    load()
    return () => controller.abort()
  }, [retry, tasteKey, watchedKey])

  const trending = movies ? data.trendMovieDay : data.trendTvDay
  const ambientBackdrops = useMemo(
    () => (data.trendMovieDay || []).filter((x) => x.backdrop_path).slice(0, 4).map((x) => x.backdrop_path),
    [data.trendMovieDay]
  )

  useEffect(() => {
    if (ambientBackdrops.length < 2) return
    const timer = setInterval(() => setAmbientIndex((i) => (i + 1) % ambientBackdrops.length), 8000)
    return () => clearInterval(timer)
  }, [ambientBackdrops])

  const getYear = (item) => {
    const date = item.release_date || item.first_air_date
    return date ? String(date).slice(0, 4) : '—'
  }

  const surpriseMe = () => {
    const pool = [...(data.trendMovieDay || []), ...(data.topMovies || []), ...(data.trendTvDay || [])]
      .filter((item) => item.id && (item.title || item.name))
    if (!pool.length) return
    const chosen = pool[Math.floor(Math.random() * pool.length)]
    router.push(chosen.title ? `/details/${chosen.id}` : `/tv/${chosen.id}`)
  }

  const renderRow = (title, items, type = 'movie', { numbered = false, href, limit = 8 } = {}) => {
    const list = (items || []).slice(0, limit)
    if (!list.length) return null
    return (
      <section className="home-row">
        <div className="section-head">
          <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>{title}</h2>
          {href && <Link href={href} className="section-link">Explore more →</Link>}
        </div>
        <div className="media-grid">
          {list.map((item, i) => (
            <MediaCard key={item.id} item={item} type={type} rank={numbered ? i + 1 : undefined} />
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="page-shell">
      <Navbar />

      <main className="content-wrap">
        {ambientBackdrops.length > 0 && (
          <div className="ambient-hero" aria-hidden="true">
            <Image
              src={`https://image.tmdb.org/t/p/w1280${ambientBackdrops[ambientIndex % ambientBackdrops.length]}`}
              alt=""
              fill
              sizes="100vw"
              priority
            />
          </div>
        )}

        <div style={{ position: 'relative', zIndex: 1 }}>
          {continueItems.length > 0 && (
            <section className="continue-section">
              <div className="section-head">
                <div>
                  <div className="eyebrow">Pick up where you left off</div>
                  <h2 className="section-title" style={{ fontSize: 'clamp(24px,3vw,34px)' }}>Continue watching</h2>
                </div>
              </div>

              <div className="continue-grid">
                {continueItems.slice(0, 8).map((item) => {
                  const key = `${item.type}:${item.id}`
                  const pct = item.duration > 0 ? Math.min(100, Math.round((item.currentTime / item.duration) * 100)) : 0
                  const remainingMin = item.duration > 0 ? Math.max(1, Math.round((item.duration - item.currentTime) / 60)) : null
                  const href = item.type === 'tv'
                    ? `/playtv/${item.id}?s=${item.season || 1}&e=${item.episode || 1}`
                    : `/playmovie/${item.id}`
                  return (
                    <div className="continue-card" key={key}>
                      <Link href={href} className="continue-link" onClick={() => rememberTitle(item.id, item.title)}>
                        <div className="continue-poster">
                          {item.poster ? (
                            <Image src={item.poster.startsWith('http') ? item.poster : `https://image.tmdb.org/t/p/w342${item.poster}`} alt={item.title || ''} fill sizes="72px" />
                          ) : (
                            <div className="poster-fallback">No image</div>
                          )}
                        </div>
                        <div className="continue-meta">
                          <strong>{item.title}</strong>
                          <span>
                            {item.type === 'tv' ? `S${item.season || 1} E${item.episode || 1} · ` : ''}
                            {item.currentTime > 0
                              ? (remainingMin ? `${remainingMin} min left` : 'Resume')
                              : 'Start watching'}
                          </span>
                          <div className="continue-bar"><div style={{ width: `${pct}%` }} /></div>
                        </div>
                      </Link>
                      <button
                        type="button"
                        className="continue-remove"
                        aria-label={`Remove ${item.title} from continue watching`}
                        onClick={() => {
                          clearContinueEntry(item.type, item.id)
                          setContinueItems((prev) => prev.filter((x) => `${x.type}:${x.id}` !== key))
                        }}
                      >×</button>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {watchlist.length > 0 && (
            <section className="home-row">
              <div className="section-head">
                <h2 className="section-title" style={{ fontSize: 'clamp(22px,2.5vw,30px)' }}>My List</h2>
                <Link href="/mylist" className="section-link">Manage list →</Link>
              </div>
              <div className="media-grid">
                {watchlist.slice(0, 8).map((item) => (
                  <MediaCard
                    key={`${item.type}:${item.id}`}
                    item={{ id: item.id, [item.type === 'tv' ? 'name' : 'title']: item.title, poster_path: item.poster, vote_average: item.rating, first_air_date: item.year ? `${item.year}-01-01` : null, release_date: item.year ? `${item.year}-01-01` : null }}
                    type={item.type}
                  />
                ))}
              </div>
            </section>
          )}

          <section className="home-switch">
            <div className="mode-toggle" aria-label="Content type">
              <button type="button" className={`mode-btn ${movies ? 'active' : ''}`} onClick={() => setMovies(true)}>
                Movies
              </button>
              <button type="button" className={`mode-btn ${!movies ? 'active' : ''}`} onClick={() => setMovies(false)}>
                TV Series
              </button>
            </div>
            <div style={{ display: 'flex', gap: 10, marginLeft: 12, flexWrap: 'wrap' }}>
              <Link href="/moods" className="surprise-btn" style={{ textDecoration: 'none' }}>
                Watch by mood
              </Link>
              <Link href="/guess" className="surprise-btn" style={{ textDecoration: 'none' }}>
                🎯 Guess the movie
              </Link>
              <Link href="/spin" className="surprise-btn" style={{ textDecoration: 'none' }}>
                🎡 Spin my list
              </Link>
              <Link href="/taste" className="surprise-btn" style={{ textDecoration: 'none' }}>
                🧬 Taste DNA
              </Link>
              <button type="button" className="surprise-btn" onClick={surpriseMe}>
                <FaShuffle size={12} /> Surprise me
              </button>
            </div>
          </section>

          <section className="home-layout">
            <div>
              {error ? (
                <ErrorState message={error} onRetry={() => setRetry((n) => n + 1)} />
              ) : loading ? (
                <SkeletonGrid count={12} />
              ) : (
                <div className="media-grid">
                  {(trending || []).map((item) => (
                    <MediaCard key={item.id} item={item} type={movies ? 'movie' : 'tv'} />
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                <Link href={`/browse?type=${movies ? 'movie' : 'tv'}`} className="section-link">
                  Browse all {movies ? 'movies' : 'series'} <FaArrowRight size={12} style={{ marginLeft: 4, verticalAlign: 'middle' }} />
                </Link>
              </div>
            </div>

            <aside className="panel people-panel">
              <div className="eyebrow">Spotlight</div>
              <h2>Trending people</h2>
              <p className="panel-sub">The names getting the most attention today.</p>
              <div className="people-list">
                {(data.artists || []).slice(0, 6).map((person, index) => (
                  <Link key={person.id} href={`/person/${person.id}`} className="person-row">
                    {person.profile_path ? (
                      <Image
                        className="person-avatar"
                        src={`https://image.tmdb.org/t/p/w185${person.profile_path}`}
                        alt={person.name}
                        width={44}
                        height={44}
                        loading="lazy"
                      />
                    ) : (
                      <div className="person-rank">{index + 1}</div>
                    )}
                    <div className="person-info">
                      <strong>{person.name}</strong>
                      <span>{person.known_for_department || 'Artist'}</span>
                    </div>
                  </Link>
                ))}
              </div>

              {(trending || []).length > 0 && (
                <div className="sidebar-section">
                  <div className="sidebar-heading">Top rated {movies ? 'movies' : 'series'}</div>
                  <div className="mini-list">
                    {[...trending]
                      .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
                      .slice(0, 4)
                      .map((item) => {
                        const title = movies ? item.title : item.name
                        const poster = item.poster_path || item.backdrop_path
                        return (
                          <Link
                            key={item.id}
                            href={movies ? `/details/${item.id}` : `/tv/${item.id}`}
                            className="mini-item"
                            onClick={() => rememberTitle(item.id, title)}
                          >
                            {poster ? (
                              <Image src={`https://image.tmdb.org/t/p/w185${poster}`} alt={title || ''} width={52} height={76} loading="lazy" />
                            ) : (
                              <div className="mini-thumb" />
                            )}
                            <div className="mini-info">
                              <strong>{title}</strong>
                              <span>★ {item.vote_average ? item.vote_average.toFixed(1) : 'N/A'} · {getYear(item)}</span>
                            </div>
                          </Link>
                        )
                      })}
                  </div>
                </div>
              )}
            </aside>
          </section>

          {renderRow('Top 10 today', movies ? data.trendMovieWeek : data.trendTvWeek, movies ? 'movie' : 'tv', { numbered: true, limit: 10 })}
          {lastWatched && data.becauseYouWatched?.length > 0 &&
            renderRow(`Because you watched ${lastWatched.title}`, data.becauseYouWatched, lastWatched.type, { limit: 8 })}
          {tasteGenres.length > 0 && data.forYou?.length > 0 &&
            renderRow('Picked for you', data.forYou, 'movie', { limit: 8 })}
          {renderRow('Top rated of all time', movies ? data.topMovies : data.topTv, movies ? 'movie' : 'tv', { href: `/browse?type=${movies ? 'movie' : 'tv'}&sort=vote_average.desc` })}
          {renderRow(movies ? 'Now playing in theaters' : 'New episodes this week', movies ? data.nowMovies : data.onAirTv, movies ? 'movie' : 'tv')}
          {renderRow(movies ? 'Coming soon' : 'Trending this week', movies ? data.upcoming : data.trendTvWeek, movies ? 'movie' : 'tv')}
          {movies && renderRow('Highest-grossing movies', data.highestGrossing, 'movie')}

          {movies && collections.length > 0 && (
            <section className="home-row">
              <div className="section-head">
                <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>Franchises in order</h2>
              </div>
              <div className="media-grid">
                {collections.map((c) => (
                  <Link key={c.id} href={`/collection/${c.id}`} className="media-card" onMouseEnter={() => router.prefetch(`/collection/${c.id}`)}>
                    <div className="media-poster">
                      {c.poster_path ? (
                        <Image src={`https://image.tmdb.org/t/p/w500${c.poster_path}`} alt={c.name} fill sizes="(max-width: 700px) 50vw, 220px" loading="lazy" />
                      ) : (
                        <div className="poster-fallback">No image</div>
                      )}
                      <div className="media-rating">{c.parts.length} films</div>
                      <div className="media-overlay"><span><FaPlay size={12} /> View in order</span></div>
                    </div>
                    <div className="media-meta">
                      <h3>{c.name}</h3>
                      <p>Collection · {c.parts.length} movies</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {recentSearches.length > 0 && (
            <section className="home-row">
              <div className="section-head">
                <h2 className="section-title" style={{ fontSize: 'clamp(18px,2vw,22px)' }}>Recent searches</h2>
              </div>
              <div className="taste-row">
                {recentSearches.map((q) => (
                  <Link key={q} href={`/searched/${encodeURIComponent(q)}`} className="chip">{q}</Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}
