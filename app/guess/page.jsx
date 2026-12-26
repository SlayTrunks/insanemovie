'use client'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { SkeletonList } from '@/components/Skeleton'
import { fetchTmdb } from '@/lib/tmdb'

const IMG = 'https://image.tmdb.org/t/p'
const BEST_KEY = 'im-guess-best'
const POOLS = [1, 2, 3, 4, 5].map((page) => `/movie/top_rated?language=en-US&page=${page}`)
const FALLBACK_GENRES = ['Action', 'Adventure', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Science Fiction', 'Thriller']

const normalize = (s) => String(s || '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9 ]/g, ' ')
  .replace(/\b(the|a|an)\b/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

const similarity = (a, b) => {
  if (!a || !b) return 0
  if (a === b || a.includes(b) || b.includes(a)) return 1
  const m = a.length, n = b.length
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return 1 - prev[n] / Math.max(m, n)
}

const fmtRuntime = (min) => min ? `${Math.floor(min / 60)}h ${min % 60}m` : 'Unknown runtime'
const fmtVotes = (count) => count >= 1000000 ? `${(count / 1000000).toFixed(1)}M votes` : count >= 1000 ? `${Math.round(count / 1000)}K votes` : ''

export default function GuessPage() {
  const [mode, setMode] = useState('title')
  const [pool, setPool] = useState([])
  const [genreNames, setGenreNames] = useState({})
  const [target, setTarget] = useState(null)
  const [guess, setGuess] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const [score, setScore] = useState(0)
  const [genreChoices, setGenreChoices] = useState([])
  const [pickedGenre, setPickedGenre] = useState(null)
  const [loading, setLoading] = useState(true)
  const [roundError, setRoundError] = useState(null)
  const usedRef = useRef(new Set())

  useEffect(() => {
    try { setBest(Number(localStorage.getItem(BEST_KEY)) || 0) } catch { /* ignore */ }
    Promise.all([
      ...POOLS.map((p) => fetchTmdb(p).catch(() => ({ results: [] }))),
      fetchTmdb('/genre/movie/list?language=en-US').catch(() => ({ genres: [] })),
    ]).then((values) => {
      const seen = new Set()
      const all = values.slice(0, POOLS.length).flatMap((v) => v.results || [])
        .filter((x) => {
          if (!x.id || !x.title || !x.release_date || !x.vote_average || seen.has(x.id)) return false
          seen.add(x.id)
          return true
        })
      const wellKnown = all.filter((x) => (x.vote_count || 0) >= 5000)
      const fallback = wellKnown.length >= 20 ? wellKnown : all.filter((x) => (x.vote_count || 0) >= 1000)
      setPool(fallback.length >= 20 ? fallback : all)
      const map = {}
      ;(values[POOLS.length].genres || []).forEach((g) => { map[g.id] = g.name })
      setGenreNames(map)
      setLoading(false)
    }).catch(() => { setRoundError('Could not load the movie pool.'); setLoading(false) })
  }, [])

  const newRound = useCallback(async (currentMode = mode, currentPool = pool, currentGenres = genreNames) => {
    let candidates = currentPool.filter((x) => !usedRef.current.has(x.id))
    if (!candidates.length) { usedRef.current.clear(); candidates = currentPool }
    if (!candidates.length) return
    const seed = candidates[Math.floor(Math.random() * candidates.length)]
    usedRef.current.add(seed.id)
    setLoading(true)
    setRoundError(null)
    setGuess('')
    setFeedback(null)
    setRevealed(false)
    setPickedGenre(null)
    try {
      const data = await fetchTmdb(`/movie/${seed.id}?append_to_response=credits&language=en-US`)
      setTarget(data)
      const correctId = (data.genres || [])[0]?.id
      const correctName = currentGenres[correctId] || (data.genres || [])[0]?.name
      const names = Object.keys(currentGenres).length
        ? Object.values(currentGenres)
        : FALLBACK_GENRES
      const distractors = names.filter((n) => n !== correctName).sort(() => Math.random() - 0.5).slice(0, 3)
      setGenreChoices(correctName ? [correctName, ...distractors].sort(() => Math.random() - 0.5) : distractors)
    } catch {
      setRoundError('Could not load a round. Try again.')
    } finally {
      setLoading(false)
    }
  }, [mode, pool, genreNames])

  useEffect(() => {
    if (!loading && pool.length && !target) newRound(mode, pool, genreNames)
  }, [loading, pool, genreNames, mode, target, newRound])

  const switchMode = (next) => {
    setMode(next)
    setTarget(null)
    newRound(next, pool, genreNames)
  }

  const title = target?.title || ''
  const cleanTitle = normalize(title)
  const year = target?.release_date ? String(target.release_date).slice(0, 4) : '—'
  const genreList = (target?.genres || []).map((g) => g.name).join(', ') || 'Unknown'
  const director = (target?.credits?.crew || []).find((c) => c.job === 'Director')?.name
  const cast = (target?.credits?.cast || []).slice(0, 3).map((c) => c.name).join(', ')
  const language = target?.original_language?.toUpperCase() || '—'
  const country = target?.production_countries?.[0]?.name || ''
  const ratingHint = `Released ${year} · ★ ${target?.vote_average?.toFixed(1) || 'N/A'}${fmtVotes(target?.vote_count) ? ` (${fmtVotes(target.vote_count)})` : ''} · ${fmtRuntime(target?.runtime)}`

  const titleHints = useMemo(() => [
    { label: 'Type & genre', text: `Movie · ${genreList}` },
    { label: 'Year & rating', text: ratingHint },
    { label: 'Origin & first letter', text: `${language}${country ? ` (${country})` : ''} · Title starts with “${title.charAt(0) || '?'}” (${title.length} characters)` },
    { label: 'Director', text: director ? `Directed by ${director}` : 'Director unknown' },
    { label: 'Top cast', text: cast ? `Starring ${cast}` : 'Cast unknown' },
  ], [genreList, ratingHint, language, country, title, director, cast])

  const genreHints = useMemo(() => [
    { label: 'Year & rating', text: ratingHint },
    { label: 'Title shape', text: `Starts with “${title.charAt(0) || '?'}” · ${title.length} characters · ${language}` },
    { label: 'Director', text: director ? `Directed by ${director}` : 'Director unknown' },
    { label: 'Top cast', text: cast ? `Starring ${cast}` : 'Cast unknown' },
  ], [ratingHint, title, language, director, cast])

  const hints = mode === 'title' ? titleHints : genreHints

  const win = useCallback((earned) => {
    setRevealed(true)
    setFeedback('correct')
    setStreak((s) => {
      const next = s + 1
      setBest((b) => {
        const bestNext = Math.max(b, next)
        try { localStorage.setItem(BEST_KEY, String(bestNext)) } catch { /* ignore */ }
        return bestNext
      })
      return next
    })
    setScore((s) => s + earned)
  }, [])

  const submitTitle = (e) => {
    e.preventDefault()
    if (!target || revealed) return
    const g = normalize(guess)
    if (!g) return
    if (g === cleanTitle || similarity(g, cleanTitle) >= 0.84) win(50)
    else {
      setStreak(0)
      setFeedback('wrong')
    }
  }

  const chooseGenre = (name) => {
    if (!target || revealed) return
    setPickedGenre(name)
    const correct = (target.genres || [])[0]?.name
    if (name === correct) win(50)
    else setStreak(0)
  }

  const revealAnswer = () => {
    setRevealed(true)
    setStreak(0)
    setFeedback('revealed')
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap guess-page">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Highest-rated classics &amp; modern greats</div>
            <h1 className="section-title">Guess the movie</h1>
            <p className="section-subtitle">
              {mode === 'title'
                ? 'Famous, top-rated movies from any era. All the clues are up front — can you name it?'
                : 'Guess the main genre (movie type) of a famous top-rated movie. All clues are up front.'}
            </p>
          </div>
          <div className="guess-scoreboard">
            <div><strong>{streak}</strong><span>Streak</span></div>
            <div><strong>{best}</strong><span>Best</span></div>
            <div><strong>{score}</strong><span>Points</span></div>
          </div>
        </div>

        <div className="season-tabs" style={{ marginBottom: 18 }}>
          <button type="button" className={`chip ${mode === 'title' ? 'active' : ''}`} onClick={() => switchMode('title')}>
            🎯 Guess the title
          </button>
          <button type="button" className={`chip ${mode === 'genre' ? 'active' : ''}`} onClick={() => switchMode('genre')}>
            🏷️ Guess the movie type
          </button>
        </div>

        {loading || !target ? (
          <SkeletonList count={3} />
        ) : roundError ? (
          <div className="panel empty-state">{roundError}</div>
        ) : (
          <div className="guess-board panel">
            <div className="guess-hints">
              <div className="section-head">
                <div>
                  <div className="eyebrow">All clues up front · {hints.length} hints</div>
                  <h2 style={{ fontSize: 21 }}>
                    {revealed ? `It was "${title}"` : mode === 'title' ? 'Name this movie' : 'What type of movie is this?'}
                  </h2>
                </div>
              </div>

              <div className="hint-list">
                {hints.map((hint, i) => (
                  <div key={i} className="hint-item">
                    <span className="hint-num">{i + 1}</span>
                    <div>
                      <span className="hint-label">{hint.label}</span>
                      <strong>{hint.text}</strong>
                    </div>
                  </div>
                ))}
              </div>

              {!revealed && (
                mode === 'title' ? (
                  <form className="guess-form" onSubmit={submitTitle}>
                    <input
                      className="text-input"
                      placeholder="Type the movie title..."
                      value={guess}
                      onChange={(e) => { setGuess(e.target.value); setFeedback(null) }}
                      autoComplete="off"
                    />
                    <button type="submit" className="play-btn">Check guess</button>
                  </form>
                ) : (
                  <div className="genre-choices">
                    {genreChoices.map((name) => (
                      <button
                        key={name}
                        type="button"
                        className={`chip ${pickedGenre === name ? (feedback === 'correct' ? 'active' : '') : ''}`}
                        onClick={() => chooseGenre(name)}
                      >{name}</button>
                    ))}
                  </div>
                )
              )}

              {feedback === 'wrong' && <p className="guess-feedback wrong">Not quite — all the clues are above. Give it another shot.</p>}
              {feedback === 'revealed' && <p className="guess-feedback">The answer was <strong>{title}</strong> ({genreList}).</p>}
              {feedback === 'correct' && <p className="guess-feedback correct">Correct! +50 points · Streak {streak}</p>}

              <div className="details-actions" style={{ marginTop: 18 }}>
                {!revealed && <button type="button" className="secondary-btn" onClick={revealAnswer}>Give up &amp; reveal</button>}
                {revealed && <Link href={`/playmovie/${target.id}`} className="play-btn">Play now</Link>}
                {revealed && <Link href={`/details/${target.id}`} className="secondary-btn">Movie details</Link>}
                <button type="button" className="secondary-btn" onClick={() => newRound(mode, pool, genreNames)}>Next movie →</button>
              </div>
            </div>

            <div className={`guess-answer-card ${revealed ? 'revealed' : 'blurred'}`}>
              {target.poster_path && (
                <Image src={`${IMG}/w500${target.poster_path}`} alt={revealed ? title : 'Blurred movie poster'} fill sizes="260px" />
              )}
              {!revealed && <div className="guess-question">?</div>}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
