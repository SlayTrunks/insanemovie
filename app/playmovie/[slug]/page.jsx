'use client'
import Image from 'next/image'
import Navbar from '@/components/Navbar'
import Link from 'next/link'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { FaArrowLeft, FaHeart, FaStar } from 'react-icons/fa'
import { buildEmbedUrl, DEFAULT_AGGREGATOR, getAggregator } from '@/lib/aggregators'
import { clearContinueEntry, getContinueEntry, saveContinueEntry, touchContinueEntry } from '@/lib/continueWatching'
import { fetchTmdb, getCached, getTitleHint, rememberTitle } from '@/lib/tmdb'
import { addHistory, hasItem, onLibraryChange, setRating, toggleItem } from '@/lib/watchlist'
import WatchlistButton from '@/components/WatchlistButton'

const EMBED_ORIGIN = 'https://embed.vidrift.net'
const fmtTime = (sec) => {
  const s = Math.floor(sec || 0)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const Page = ({ params }) => {
  const moviePath = `/movie/${params.slug}`
  const recPath = `/movie/${params.slug}/recommendations`
  const iframeRef = useRef(null)
  const [movie, setMovie] = useState(() => getCached(moviePath) || { title: getTitleHint(params.slug) })
  const [recommendations, setRecommendations] = useState(() => (getCached(recPath)?.results || []).slice(0, 4))
  const [retry, setRetry] = useState(0)
  const [wontPlay, setWontPlay] = useState(false)
  const [resumeNotice, setResumeNotice] = useState('')
  const [favorite, setFavorite] = useState(false)
  const [myRating, setMyRating] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const [movieData, recData] = await Promise.all([
          getCached(moviePath) ? Promise.resolve(getCached(moviePath)) : fetchTmdb(moviePath, { signal: controller.signal }),
          getCached(recPath) ? Promise.resolve(getCached(recPath)) : fetchTmdb(recPath, { signal: controller.signal }),
        ])
        setMovie(movieData)
        setRecommendations(Array.isArray(recData.results) ? recData.results.slice(0, 4) : [])
      } catch (error) {
        if (error.name !== 'AbortError') console.error('Error fetching data:', error.message)
      }
    }
    load()
    return () => controller.abort()
  }, [moviePath, recPath])

  useEffect(() => {
    touchContinueEntry({
      type: 'movie',
      id: params.slug,
      title: movie?.title || getTitleHint(params.slug) || 'Movie',
      poster: movie?.poster_path || null,
    })
    addHistory('movie', params.slug, {
      title: movie?.title || getTitleHint(params.slug) || 'Movie',
      poster: movie?.poster_path || null,
      genres: (movie?.genres || movie?.genre_ids || []).map((g) => (typeof g === 'object' ? g.id : g)),
    })
  }, [params.slug, movie])

  useEffect(() => {
    const sync = () => {
      setFavorite(hasItem('favorites', 'movie', params.slug))
      try {
        const lib = JSON.parse(window.localStorage.getItem('im-library') || '{}')
        setMyRating(Number(lib.ratings?.[`movie:${params.slug}`]?.score) || 0)
      } catch { setMyRating(0) }
    }
    sync()
    return onLibraryChange(sync)
  }, [params.slug])

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== EMBED_ORIGIN) return
      const data = event.data
      if (!data || String(data.tmdbId) !== String(params.slug)) return

      if (data.type === 'vidrift:wont-play') setWontPlay(true)
      if (data.type === 'vidrift:progress' || data.type === 'vidrift:paused' || data.type === 'vidrift:state') {
        const currentTime = Number(data.currentTime) || 0
        if (currentTime <= 0) return
        setWontPlay(false)
        const existing = getContinueEntry('movie', params.slug)
        saveContinueEntry({
          type: 'movie',
          id: params.slug,
          title: movie?.title || getTitleHint(params.slug) || 'Movie',
          poster: movie?.poster_path || null,
          currentTime,
          duration: Number(data.duration) || existing?.duration || 0,
          updatedAt: Date.now(),
        })
      }
      if (data.type === 'vidrift:ended') clearContinueEntry('movie', params.slug)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [params.slug, movie])

  const handleLoad = () => {
    if (!iframeRef.current?.contentWindow) return
    const win = iframeRef.current.contentWindow
    win.postMessage({ type: 'vidrift:get-state' }, EMBED_ORIGIN)
    const entry = getContinueEntry('movie', params.slug)
    if (entry?.currentTime > 30) {
      win.postMessage({ type: 'vidrift:resume', currentTime: entry.currentTime }, EMBED_ORIGIN)
      setResumeNotice(`Resumed from ${fmtTime(entry.currentTime)}`)
    }
  }

  const retryPlayer = () => {
    setWontPlay(false)
    setRetry((n) => n + 1)
  }

  const current = useMemo(() => getAggregator(DEFAULT_AGGREGATOR), [])
  const src = useMemo(() => buildEmbedUrl(current, { type: 'movie', id: params.slug }), [current, params.slug])
  const iframeKey = `${src}:${retry}`
  const title = movie?.title || getTitleHint(params.slug) || 'Movie'
  const meta = {
    title,
    poster: movie?.poster_path || null,
    backdrop: movie?.backdrop_path || null,
    year: movie?.release_date ? new Date(movie.release_date).getFullYear() : null,
    rating: movie?.vote_average || null,
    genres: (movie?.genres || movie?.genre_ids || []).map((g) => (typeof g === 'object' ? g.id : g)),
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap watch-page">
        <Link href={`/details/${params.slug}`} className="back-link"><FaArrowLeft size={12} /> Back to details</Link>

        <div className="watch-layout">
          <section className="panel player-panel">
            <div className="player-header">
              <div>
                <div className="eyebrow">Now playing</div>
                <h1>{title}</h1>
                <p>
                  {movie?.release_date ? new Date(movie.release_date).getFullYear() : ''}
                  {movie?.runtime ? ` · ${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : ''}
                  {movie?.vote_average ? ` · ★ ${movie.vote_average.toFixed(1)}` : ''}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <WatchlistButton type="movie" id={params.slug} meta={meta} variant="button" />
                <button
                  type="button"
                  className={`secondary-btn watchlist-action ${favorite ? 'active' : ''}`}
                  onClick={() => toggleItem('favorites', 'movie', params.slug, meta)}
                  aria-label="Favorite"
                ><FaHeart size={14} /></button>
                <div className="star-rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" className={`star-btn ${n <= myRating ? 'on' : ''}`} onClick={() => {
                      const next = myRating === n ? 0 : n
                      setMyRating(next)
                      setRating('movie', params.slug, next, { title, poster: meta.poster })
                    }} aria-label={`Rate ${n} out of 5`}><FaStar /></button>
                  ))}
                </div>
              </div>
            </div>

            <div className="player-box">
              <iframe
                ref={iframeRef}
                key={iframeKey}
                src={src}
                className="player-frame"
                allowFullScreen
                allow="encrypted-media; autoplay; picture-in-picture"
                title="Movie player"
                onLoad={handleLoad}
              />
              {wontPlay && (
                <div className="player-status-overlay">
                  <div>
                    <h3>This title isn&apos;t playing right now</h3>
                    <p>All available servers failed for this movie. Try again in a moment or check back later.</p>
                    <button type="button" className="play-btn" onClick={retryPlayer}>Retry player</button>
                  </div>
                </div>
              )}
            </div>

            {resumeNotice && (
              <div className="resume-toast">
                <span>{resumeNotice}</span>
                <button type="button" onClick={() => setResumeNotice('')} aria-label="Dismiss">×</button>
              </div>
            )}

            <p className="shortcut-hints">
              Player shortcuts: <kbd>Space</kbd> play/pause · <kbd>←</kbd><kbd>→</kbd> seek · <kbd>F</kbd> fullscreen · <kbd>M</kbd> mute · <kbd>C</kbd> subtitles
            </p>

            {/* Fallback source selector commented out — VidRift handles all sources
            <div className="player-toolbar player-toolbar-bottom">
              <div className="toolbar-group">
                <label className="toolbar-label" htmlFor="aggregator">Fallback source</label>
                <select id="aggregator" className="select-input toolbar-select" value={aggregator} onChange={(e) => setAggregator(e.target.value)}>
                  {AGGREGATORS.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
                </select>
              </div>
            </div>
            */}
          </section>

          <aside className="panel rail-panel">
            <h2>More like this</h2>
            <div className="rail-list">
              {recommendations.length === 0 && (
                <p style={{ color: '#9aa8bc', fontSize: 14, margin: 0 }}>No recommendations available.</p>
              )}
              {recommendations.map((item) => (
                <Link
                  key={item.id}
                  href={`/details/${item.id}`}
                  className="rail-item"
                  onClick={() => rememberTitle(item.id, item.title)}
                >
                  {item.poster_path ? (
                    <Image src={`https://image.tmdb.org/t/p/w185${item.poster_path}`} alt={item.title || 'Poster'} width={58} height={87} loading="lazy" />
                  ) : <div className="rail-thumb" />}
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.release_date ? new Date(item.release_date).getFullYear() : 'Movie'}{item.vote_average ? ` · ★ ${item.vote_average.toFixed(1)}` : ''}</p>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}

export default Page
