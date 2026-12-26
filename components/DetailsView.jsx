'use client'
import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FaPlay, FaArrowLeft, FaHeart, FaShare, FaStar, FaTrailer } from 'react-icons/fa'
import { fetchTmdb, rememberTitle } from '@/lib/tmdb'
import { addHistory, getTasteGenres, hasItem, onLibraryChange, setRating, toggleItem } from '@/lib/watchlist'
import { SkeletonList } from './Skeleton'
import ErrorState from './ErrorState'
import WatchlistButton from './WatchlistButton'
import Navbar from './Navbar'

const IMG = 'https://image.tmdb.org/t/p'
const getYear = (item, type) => {
  const date = item.release_date || item.first_air_date
  return date ? String(date).slice(0, 4) : '—'
}
const getRuntime = (details) => details.runtime
  ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m`
  : '—'
const pickProviderCountry = (providers) => {
  if (!providers) return null
  const results = providers.results || {}
  return results.US || results.GB || Object.values(results).find((r) => r.flatrate?.length || r.rent?.length || r.buy?.length) || null
}

export default function DetailsView({ type, details, videos, credits, similar, reviews, providers, initialSeason, initialSeasonData, collection }) {
  const router = useRouter()
  const isTv = type === 'tv'
  const title = isTv ? details.name : details.title
  const year = getYear(details, type)
  const rating = details.vote_average ? details.vote_average.toFixed(1) : 'N/A'
  const href = isTv ? `/tv/${details.id}` : `/details/${details.id}`
  const playHref = isTv
    ? `/playtv/${details.id}?s=${initialSeason || 1}&e=1`
    : `/playmovie/${details.id}`

  const [trailerKey, setTrailerKey] = useState(null)
  const [showTrailer, setShowTrailer] = useState(false)
  const [favorite, setFavorite] = useState(false)
  const [myRating, setMyRating] = useState(0)
  const [copied, setCopied] = useState(false)
  const [tasteGenres, setTasteGenres] = useState([])
  const [season, setSeason] = useState(initialSeason || 1)
  const [seasonData, setSeasonData] = useState(initialSeasonData || null)
  const [seasonLoading, setSeasonLoading] = useState(false)
  const [seasonError, setSeasonError] = useState(null)

  useEffect(() => {
    const yt = (videos?.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer')
      || (videos?.results || []).find((v) => v.site === 'YouTube')
    if (yt) setTrailerKey(yt.key)

    const sync = () => {
      setFavorite(hasItem('favorites', type, details.id))
      setMyRating(Number(readLibraryRating()) || 0)
      setTasteGenres(getTasteGenres())
    }
    const readLibraryRating = () => {
      try {
        const lib = JSON.parse(window.localStorage.getItem('im-library') || '{}')
        return lib.ratings?.[`${type}:${details.id}`]?.score || 0
      } catch { return 0 }
    }
    sync()
    return onLibraryChange(sync)
  }, [type, details.id, videos])

  useEffect(() => {
    addHistory(type, details.id, {
      title,
      poster: details.poster_path || null,
      genres: (details.genres || []).map((g) => g.id),
      runtime: details.runtime || 0,
      vote_average: details.vote_average || 0,
      release_date: details.release_date || null,
      first_air_date: details.first_air_date || null,
      year: year !== '—' ? year : null,
      original_language: details.original_language || null,
      origin_country: details.origin_country || [],
      director: (credits?.crew || []).find((c) => c.job === 'Director')?.name || null,
    })
    rememberTitle(details.id, title)
  }, [type, details.id, title, details.poster_path, details.genres, details.runtime, details.vote_average, details.release_date, details.first_air_date, details.original_language, details.origin_country, year, credits])

  useEffect(() => {
    router.prefetch(playHref)
  }, [router, playHref])

  const loadSeason = async (num) => {
    setSeason(num)
    setSeasonLoading(true)
    setSeasonError(null)
    try {
      const data = await fetchTmdb(`/tv/${details.id}/season/${num}?language=en-US`)
      setSeasonData(data)
    } catch {
      setSeasonError('Could not load this season.')
    } finally {
      setSeasonLoading(false)
    }
  }

  const handleFavorite = () => toggleItem('favorites', type, details.id, {
    title,
    poster: details.poster_path || null,
    backdrop: details.backdrop_path || null,
    year,
    rating: details.vote_average || null,
    genres: (details.genres || []).map((g) => g.id),
  })

  const handleRating = (score) => {
    const next = myRating === score ? 0 : score
    setMyRating(next)
    setRating(type, details.id, next, { title, poster: details.poster_path || null })
  }

  const handleShare = async () => {
    const url = `${window.location.origin}${href}`
    try {
      await navigator.share({ title, text: details.overview?.slice(0, 100), url })
    } catch {
      await navigator.clipboard?.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const meta = {
    title,
    poster: details.poster_path || null,
    backdrop: details.backdrop_path || null,
    year,
    rating: details.vote_average || null,
    genres: (details.genres || []).map((g) => g.id),
  }
  const country = pickProviderCountry(providers)
  const providerList = [
    ...(country?.flatrate || []).map((p) => ({ ...p, kind: 'Stream' })),
    ...(country?.rent || []).map((p) => ({ ...p, kind: 'Rent' })),
    ...(country?.buy || []).map((p) => ({ ...p, kind: 'Buy' })),
  ].filter((p, i, arr) => arr.findIndex((x) => x.provider_id === p.provider_id && x.kind === p.kind) === i)

  const cast = (credits?.cast || []).slice(0, 12)
  const crew = (credits?.crew || []).filter((c) => ['Director', 'Creator', 'Executive Producer'].includes(c.job)).slice(0, 4)
  const similarItems = (similar?.results || []).slice(0, 8)
  const reviewItems = (reviews?.results || []).filter((r) => r.content?.length > 40).slice(0, 3)
  const seasons = (details.seasons || []).filter((s) => s.season_number >= 0)
  const episodes = seasonData?.episodes || []

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap details-page">
        <Link href="/" className="back-link"><FaArrowLeft size={12} /> Back to home</Link>

        <section className="details-hero">
          <div className="details-backdrop">
            {details.backdrop_path && (
              <Image className="bg" src={`${IMG}/original${details.backdrop_path}`} alt="" fill sizes="100vw" priority />
            )}
            <div className="details-content">
              <div>
                {details.poster_path ? (
                  <Image
                    className="details-poster"
                    src={`${IMG}/w500${details.poster_path}`}
                    alt={title}
                    width={260}
                    height={390}
                    priority
                  />
                ) : (
                  <div className="details-poster" style={{ display: 'grid', placeItems: 'center', color: '#9aa8bc' }}>No poster</div>
                )}
              </div>

              <div className="details-info">
                <div className="eyebrow">{isTv ? 'TV Series' : 'Movie'}</div>
                <h1 className="details-title">{title}</h1>

                <div className="meta-row">
                  <span className="meta-pill"><strong>★ {rating}</strong> Rating</span>
                  <span className="meta-pill">{year}</span>
                  {!isTv && <span className="meta-pill">{getRuntime(details)}</span>}
                  {isTv && <span className="meta-pill">{details.number_of_seasons} Season{details.number_of_seasons === 1 ? '' : 's'}</span>}
                  {isTv && <span className="meta-pill">{details.number_of_episodes} Episodes</span>}
                  {details.status && <span className="meta-pill">{details.status}</span>}
                  {details.age_rating && <span className="meta-pill">{details.age_rating}</span>}
                </div>

                {details.genres?.length > 0 && (
                  <div className="genre-row">
                    {details.genres.map((genre) => (
                      <Link key={genre.id} href={`/browse?type=${type}&genre=${genre.id}`} className="genre-chip">
                        {genre.name}
                      </Link>
                    ))}
                  </div>
                )}

                <p className="details-overview">{details.overview || 'No overview available for this title.'}</p>

                {details.belongs_to_collection && (
                  <Link href={`/collection/${details.belongs_to_collection.id}`} className="section-link" style={{ display: 'inline-block', marginBottom: 16 }}>
                    Part of {details.belongs_to_collection.name} · View in order →
                  </Link>
                )}

                <div className="details-actions">
                  <Link href={playHref} className="play-btn" onClick={() => rememberTitle(details.id, title)}>
                    <FaPlay size={14} /> {isTv ? 'Play series' : 'Play movie'}
                  </Link>
                  {trailerKey && (
                    <button type="button" className="secondary-btn" onClick={() => setShowTrailer(true)}>
                      <FaTrailer size={14} /> Watch trailer
                    </button>
                  )}
                  <WatchlistButton type={type} id={details.id} meta={meta} variant="button" />
                  <button
                    type="button"
                    className={`secondary-btn watchlist-action ${favorite ? 'active' : ''}`}
                    onClick={handleFavorite}
                    aria-pressed={favorite}
                  >
                    <FaHeart size={14} /> {favorite ? 'Favorited' : 'Favorite'}
                  </button>
                  <button type="button" className="secondary-btn" onClick={handleShare}>
                    <FaShare size={14} /> {copied ? 'Link copied' : 'Share'}
                  </button>
                </div>

                <div className="rating-row" style={{ marginTop: 18 }}>
                  <span>Your rating:</span>
                  <div className="star-rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`star-btn ${n <= myRating ? 'on' : ''}`}
                        onClick={() => handleRating(n)}
                        aria-label={`Rate ${n} out of 5`}
                      >
                        <FaStar />
                      </button>
                    ))}
                  </div>
                  {tasteGenres.length > 0 && <span>· Used to personalize your picks</span>}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="details-body">
          <div className="panel info-panel">
            <h2>Storyline</h2>
            <p>{details.overview || 'No overview available for this title.'}</p>
            {details.tagline && (
              <p style={{ marginTop: 18, color: '#f0d9bf', fontStyle: 'italic' }}>&ldquo;{details.tagline}&rdquo;</p>
            )}
          </div>

          <div className="panel info-panel">
            <h2>Details</h2>
            <div className="fact-list">
              <div className="fact"><span>{isTv ? 'First air date' : 'Release date'}</span><strong>{isTv ? details.first_air_date || '—' : details.release_date || '—'}</strong></div>
              {!isTv && <div className="fact"><span>Runtime</span><strong>{getRuntime(details)}</strong></div>}
              {isTv && <div className="fact"><span>Seasons</span><strong>{details.number_of_seasons ?? '—'}</strong></div>}
              {isTv && <div className="fact"><span>Episodes</span><strong>{details.number_of_episodes ?? '—'}</strong></div>}
              {isTv && details.networks?.length > 0 && <div className="fact"><span>Network</span><strong>{details.networks[0].name}</strong></div>}
              <div className="fact"><span>Status</span><strong>{details.status || '—'}</strong></div>
              <div className="fact"><span>Language</span><strong>{details.original_language?.toUpperCase() || '—'}</strong></div>
              <div className="fact"><span>Budget</span><strong>{details.budget ? `$${details.budget.toLocaleString()}` : '—'}</strong></div>
              <div className="fact"><span>Revenue</span><strong>{details.revenue ? `$${details.revenue.toLocaleString()}` : '—'}</strong></div>
            </div>
          </div>
        </section>

        {providerList.length > 0 && (
          <section className="details-section">
            <div className="section-head">
              <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>Where to watch officially</h2>
              {country?.link && <a href={country.link} target="_blank" rel="noreferrer" className="section-link">All providers →</a>}
            </div>
            <div className="provider-row">
              {providerList.map((p) => (
                <span key={`${p.provider_id}-${p.kind}`} className="provider-chip">
                  <Image src={`${IMG}/w92${p.logo_path}`} alt={p.provider_name} width={24} height={24} loading="lazy" />
                  {p.provider_name} <span style={{ color: 'var(--muted)' }}>· {p.kind}</span>
                </span>
              ))}
            </div>
          </section>
        )}

        {isTv && seasons.length > 0 && (
          <section className="details-section">
            <div className="section-head">
              <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>Seasons &amp; Episodes</h2>
            </div>
            <div className="season-tabs">
              {seasons.map((s) => (
                <button
                  key={s.id || s.season_number}
                  type="button"
                  className={`chip ${season === s.season_number ? 'active' : ''}`}
                  onClick={() => loadSeason(s.season_number)}
                >
                  {s.name || `Season ${s.season_number}`}
                </button>
              ))}
            </div>
            {seasonLoading ? (
              <SkeletonList count={4} />
            ) : seasonError ? (
              <ErrorState message={seasonError} onRetry={() => loadSeason(season)} />
            ) : (
              <div className="episode-cards">
                {episodes.map((ep) => (
                  <Link
                    key={ep.id}
                    href={`/playtv/${details.id}?s=${season}&e=${ep.episode_number}`}
                    className="episode-card"
                    onClick={() => rememberTitle(details.id, title)}
                  >
                    <div className="episode-still">
                      {ep.still_path ? (
                        <Image src={`${IMG}/w300${ep.still_path}`} alt={ep.name || `Episode ${ep.episode_number}`} fill sizes="140px" loading="lazy" />
                      ) : null}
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
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {cast.length > 0 && (
          <section className="details-section">
            <div className="section-head">
              <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>Cast &amp; crew</h2>
            </div>
            <div className="person-strip">
              {cast.map((person) => (
                <Link key={person.id} href={`/person/${person.id}`} className="person-card">
                  <div className="person-photo">
                    {person.profile_path && (
                      <Image src={`${IMG}/w185${person.profile_path}`} alt={person.name} fill sizes="130px" loading="lazy" />
                    )}
                  </div>
                  <strong>{person.name}</strong>
                  <span>{person.character || 'Cast'}</span>
                </Link>
              ))}
            </div>
            {crew.length > 0 && (
              <p style={{ marginTop: 14, fontSize: 13, color: 'var(--muted)' }}>
                {crew.map((c, i) => (
                  <span key={`${c.id}-${c.job}`}>
                    {i > 0 ? ' · ' : ''}
                    <Link href={`/person/${c.id}`} className="inline-person-link">{c.job}: {c.name}</Link>
                  </span>
                ))}
              </p>
            )}
          </section>
        )}

        {similarItems.length > 0 && (
          <section className="details-section">
            <div className="section-head">
              <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>More like this</h2>
            </div>
            <div className="media-grid">
              {similarItems.map((item) => (
                <Link
                  key={item.id}
                  href={isTv ? `/tv/${item.id}` : `/details/${item.id}`}
                  className="media-card"
                  onMouseEnter={() => router.prefetch(isTv ? `/tv/${item.id}` : `/details/${item.id}`)}
                  onClick={() => rememberTitle(item.id, item.title || item.name)}
                >
                  <div className="media-poster">
                    {item.poster_path ? (
                      <Image src={`${IMG}/w500${item.poster_path}`} alt={item.title || item.name} fill sizes="(max-width: 700px) 50vw, 200px" loading="lazy" />
                    ) : <div className="poster-fallback">No image</div>}
                    <div className="media-rating">★ {item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</div>
                  </div>
                  <div className="media-meta">
                    <h3>{item.title || item.name}</h3>
                    <p>{getYear(item, type)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {reviewItems.length > 0 && (
          <section className="details-section">
            <div className="section-head">
              <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>Reviews</h2>
            </div>
            <div className="review-list">
              {reviewItems.map((r) => (
                <article key={r.id} className="review-card">
                  <div className="review-head">
                    <strong>{r.author}</strong>
                    {r.author_details?.rating && <span className="review-score">★ {r.author_details.rating}/10</span>}
                  </div>
                  <p>{r.content.slice(0, 420)}{r.content.length > 420 ? '…' : ''}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {collection && (
          <section className="details-section">
            <div className="section-head">
              <h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>{collection.name}</h2>
              <Link href={`/collection/${collection.id}`} className="section-link">View full order →</Link>
            </div>
            <div className="media-grid">
              {(collection.parts || []).slice(0, 8).map((part) => (
                <Link key={part.id} href={`/details/${part.id}`} className="media-card">
                  <div className="media-poster">
                    {part.poster_path ? (
                      <Image src={`${IMG}/w500${part.poster_path}`} alt={part.title} fill sizes="(max-width: 700px) 50vw, 200px" loading="lazy" />
                    ) : <div className="poster-fallback">No image</div>}
                  </div>
                  <div className="media-meta">
                    <h3>{part.title}</h3>
                    <p>{getYear(part, 'movie')}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {trailerKey && showTrailer && (
        <div className="trailer-modal" onClick={() => setShowTrailer(false)} role="presentation">
          <div className="trailer-box" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="trailer-close" onClick={() => setShowTrailer(false)} aria-label="Close trailer">×</button>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailerKey}?autoplay=1&rel=0`}
              title={`${title} trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  )
}
