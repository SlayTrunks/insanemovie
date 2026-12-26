'use client'
import Image from 'next/image'
import Link from 'next/link'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FaHeart, FaStar } from 'react-icons/fa'
import TheaterFrame from '@/components/TheaterFrame'
import WatchlistButton from '@/components/WatchlistButton'
import { buildEmbedUrl, DEFAULT_AGGREGATOR, getAggregator } from '@/lib/aggregators'
import { clearContinueEntry, getContinueEntry, saveContinueEntry, touchContinueEntry } from '@/lib/continueWatching'
import { fetchTmdb, getCached, getTitleHint } from '@/lib/tmdb'
import { addHistory, hasItem, markEpisodeWatched, onLibraryChange, readLibrary, setRating, toggleItem } from '@/lib/watchlist'

const EMBED_ORIGIN = 'https://embed.vidrift.net'
const IMG = 'https://image.tmdb.org/t/p'
const fmtTime = (sec) => {
  const s = Math.floor(sec || 0)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const Page = ({ params }) => {
  const showPath = `/tv/${params.slug}`
  const iframeRef = useRef(null)
  const queryRef = useRef(null)
  const [details, setDetails] = useState(() => getCached(showPath) || { name: getTitleHint(params.slug), seasons: [] })
  const [season, setSeason] = useState(1)
  const [episode, setEpisode] = useState(1)
  const [seasonData, setSeasonData] = useState(null)
  const [retry, setRetry] = useState(0)
  const [wontPlay, setWontPlay] = useState(false)
  const [resumeNotice, setResumeNotice] = useState('')
  const [favorite, setFavorite] = useState(false)
  const [myRating, setMyRating] = useState(0)
  const [watchedEpisodes, setWatchedEpisodes] = useState({})

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const s = Number(q.get('s'))
    const e = Number(q.get('e'))
    if (s > 0 || e > 0) queryRef.current = { s: s > 0 ? s : null, e: e > 0 ? e : null }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const data = getCached(showPath) || await fetchTmdb(showPath, { signal: controller.signal })
        setDetails(data)
        const firstSeason = (data.seasons || []).find((s) => s.season_number > 0) || data.seasons?.[0]
        setSeason(queryRef.current?.s || firstSeason?.season_number || 1)
      } catch (error) {
        if (error.name !== 'AbortError') console.error('Error fetching data:', error.message)
      }
    }
    load()
    return () => controller.abort()
  }, [showPath])

  const seasonPath = `/tv/${params.slug}/season/${season}`
  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const data = getCached(seasonPath) || await fetchTmdb(seasonPath, { signal: controller.signal })
        setSeasonData(data)
        setEpisode(queryRef.current?.s === season && queryRef.current?.e ? queryRef.current.e : 1)
        queryRef.current = null
      } catch (error) {
        if (error.name !== 'AbortError') console.error('Error fetching data:', error.message)
      }
    }
    load()
    return () => controller.abort()
  }, [seasonPath, season])

  useEffect(() => {
    const sync = () => {
      setFavorite(hasItem('favorites', 'tv', params.slug))
      try {
        const lib = readLibrary()
        setMyRating(Number(lib.ratings?.[`tv:${params.slug}`]?.score) || 0)
        setWatchedEpisodes(lib.watchedEpisodes || {})
      } catch { setMyRating(0) }
    }
    sync()
    return onLibraryChange(sync)
  }, [params.slug])

  const title = details?.name || getTitleHint(params.slug) || 'TV Series'
  const meta = {
    title,
    poster: details?.poster_path || null,
    backdrop: details?.backdrop_path || null,
    year: details?.first_air_date ? new Date(details.first_air_date).getFullYear() : null,
    rating: details?.vote_average || null,
    genres: (details?.genres || []).map((g) => g.id),
  }

  useEffect(() => {
    touchContinueEntry({ type: 'tv', id: params.slug, title, poster: details?.poster_path || null, season, episode })
    addHistory('tv', params.slug, {
      title,
      poster: details?.poster_path || null,
      genres: (details?.genres || []).map((g) => g.id),
      runtime: details?.episode_run_time?.[0] || 0,
      vote_average: details?.vote_average || 0,
      first_air_date: details?.first_air_date || null,
      original_language: details?.original_language || null,
      origin_country: details?.origin_country || [],
    })
  }, [params.slug, title, details, season, episode])

  const syncUpNext = useCallback(() => {
    if (!iframeRef.current?.contentWindow) return
    const episodes = seasonData?.episodes || []
    const idx = episodes.findIndex((e) => e.episode_number === episode)
    const next = idx >= 0 ? episodes[idx + 1] : null
    iframeRef.current.contentWindow.postMessage(
      {
        type: 'vidrift:nextup-info',
        next: next
          ? { season, episode: next.episode_number, name: next.name, still: next.still_path ? `${IMG}/w300${next.still_path}` : undefined }
          : null,
      },
      EMBED_ORIGIN
    )
  }, [episode, season, seasonData])

  useEffect(() => {
    const goTo = (s, e) => {
      if (s !== season) queryRef.current = { s, e }
      setSeason(s)
      setEpisode(e)
    }

    const onMessage = (event) => {
      if (event.origin !== EMBED_ORIGIN) return
      const data = event.data
      if (!data || String(data.tmdbId) !== String(params.slug)) return

      if (data.type === 'vidrift:wont-play') setWontPlay(true)
      if (data.type === 'vidrift:episode' && data.season > 0 && data.episode > 0) {
        goTo(Number(data.season), Number(data.episode))
        return
      }
      if (data.type === 'vidrift:nextup-play' && data.season > 0 && data.episode > 0) {
        goTo(Number(data.season), Number(data.episode))
        return
      }
      if (data.type === 'vidrift:progress' || data.type === 'vidrift:paused' || data.type === 'vidrift:state') {
        const currentTime = Number(data.currentTime) || 0
        if (currentTime <= 0) return
        setWontPlay(false)
        const existing = getContinueEntry('tv', params.slug)
        const duration = Number(data.duration) || existing?.duration || 0
        saveContinueEntry({
          type: 'tv',
          id: params.slug,
          title,
          poster: details?.poster_path || null,
          season: data.season || season,
          episode: data.episode || episode,
          currentTime,
          duration,
          updatedAt: Date.now(),
        })
        if (duration > 0 && currentTime / duration > 0.9) {
          markEpisodeWatched('tv', params.slug, data.season || season, data.episode || episode)
        }
      }
      if (data.type === 'vidrift:ended') {
        clearContinueEntry('tv', params.slug)
        markEpisodeWatched('tv', params.slug, data.season || season, data.episode || episode)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [params.slug, title, details?.poster_path, season, episode])

  const handleLoad = () => {
    if (!iframeRef.current?.contentWindow) return
    const win = iframeRef.current.contentWindow
    win.postMessage({ type: 'vidrift:get-state' }, EMBED_ORIGIN)
    syncUpNext()
    const entry = getContinueEntry('tv', params.slug)
    if (entry?.currentTime > 30 && entry.season === season && entry.episode === episode) {
      win.postMessage({ type: 'vidrift:resume', currentTime: entry.currentTime }, EMBED_ORIGIN)
      setResumeNotice(`Resumed from ${fmtTime(entry.currentTime)}`)
    }
  }

  useEffect(() => {
    syncUpNext()
  }, [syncUpNext])

  const retryPlayer = () => {
    setWontPlay(false)
    setRetry((n) => n + 1)
  }

  const seasons = useMemo(() => (details?.seasons || []).filter((s) => s.season_number >= 0), [details])
  const episodes = seasonData?.episodes || []
  const currentEpisode = episodes.find((ep) => ep.episode_number === episode)

  const current = useMemo(() => getAggregator(DEFAULT_AGGREGATOR), [])
  const src = useMemo(
    () => buildEmbedUrl(current, { type: 'tv', id: params.slug, season, episode }),
    [current, params.slug, season, episode]
  )
  const iframeKey = `${src}:${retry}`

  const subtitle = `S${season} · E${episode}${currentEpisode?.name ? ` — ${currentEpisode.name}` : ''}`

  const actions = (
    <>
      <WatchlistButton type="tv" id={params.slug} meta={meta} variant="button" />
      <button
        type="button"
        className={`secondary-btn watchlist-action ${favorite ? 'active' : ''}`}
        onClick={() => toggleItem('favorites', 'tv', params.slug, meta)}
        aria-label="Favorite"
      ><FaHeart size={14} /></button>
      <div className="star-rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className={`star-btn ${n <= myRating ? 'on' : ''}`} onClick={() => {
            const next = myRating === n ? 0 : n
            setMyRating(next)
            setRating('tv', params.slug, next, { title, poster: meta.poster })
          }} aria-label={`Rate ${n} out of 5`}><FaStar /></button>
        ))}
      </div>
    </>
  )

  return (
    <TheaterFrame
      title={title}
      subtitle={subtitle}
      backdrop={details?.backdrop_path}
      backHref={`/tv/${params.slug}`}
      sidebarLabel="Episodes"
      iframeRef={iframeRef}
      iframeKey={iframeKey}
      src={src}
      iframeTitle="TV player"
      onLoad={handleLoad}
      wontPlay={wontPlay}
      wontPlayHeading="This episode isn't playing right now"
      wontPlayMessage="VidRift couldn’t load this episode. Try again or pick another episode."
      onRetry={retryPlayer}
      resumeNotice={resumeNotice}
      onDismissResume={() => setResumeNotice('')}
      actions={actions}
    >
      <h2>Episodes</h2>
      <label className="select-label" htmlFor="season-select">Season</label>
      <select
        id="season-select"
        className="select-input"
        value={season}
        onChange={(e) => setSeason(Number(e.target.value))}
      >
        {seasons.map((s) => (
          <option key={s.id || s.season_number} value={s.season_number}>
            {s.name || `Season ${s.season_number}`}
          </option>
        ))}
      </select>

      <div className="theater-episode-count">
        {episodes.length ? `${episodes.length} episode${episodes.length === 1 ? '' : 's'}` : 'Loading episodes...'}
      </div>

      <div className="episode-cards">
        {episodes.map((ep) => (
          <button
            key={ep.id}
            type="button"
            className={`episode-card ${episode === ep.episode_number ? 'active' : ''}`}
            style={{ width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
            onClick={() => setEpisode(ep.episode_number)}
          >
            <div className="episode-still">
              {ep.still_path && (
                <Image src={`${IMG}/w300${ep.still_path}`} alt={ep.name || `Episode ${ep.episode_number}`} fill sizes="110px" loading="lazy" />
              )}
              {watchedEpisodes[`tv:${params.slug}:${season}:${ep.episode_number}`] && <span className="watched-badge">Watched</span>}
            </div>
            <div className="episode-body">
              <strong>{ep.episode_number}. {ep.name || `Episode ${ep.episode_number}`}</strong>
              <span className="episode-sub">
                {ep.runtime ? `${ep.runtime}m` : ''}
                {ep.air_date ? ` · ${ep.air_date}` : ''}
                {ep.vote_average ? ` · ★ ${ep.vote_average.toFixed(1)}` : ''}
              </span>
              <p>{ep.overview || 'No episode description available.'}</p>
            </div>
          </button>
        ))}
      </div>
    </TheaterFrame>
  )
}

export default Page
