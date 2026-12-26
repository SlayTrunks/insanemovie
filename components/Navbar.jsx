'use client'
import React, { useEffect, useRef, useState } from 'react'
import { FiSearch, FiClock, FiX } from 'react-icons/fi'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { addRecentSearch, clearRecentSearches, readLibrary } from '@/lib/watchlist'
import { rememberTitle } from '@/lib/tmdb'

const getYear = (item) => {
  const date = item.first_air_date || item.release_date
  return date ? String(date).slice(0, 4) : '—'
}

const similarity = (a, b) => {
  const x = a.toLowerCase().slice(0, 12)
  const y = b.toLowerCase().slice(0, 12)
  if (x.includes(y) || y.includes(x)) return 3
  let score = 0
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] === y[i]) score++
  return score
}

const Navbar = () => {
  const router = useRouter()
  const wrapRef = useRef(null)
  const [value, setValue] = useState('')
  const [results, setResults] = useState([])
  const [recent, setRecent] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(-1)

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    const q = value.trim()
    if (!q) {
      setResults([])
      setSuggestions([])
      setLoading(false)
      setActive(-1)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/tmdb/search/multi?query=${encodeURIComponent(q)}&language=en-US&include_adult=false`, {
          signal: controller.signal,
        })
        const data = await res.json()
        const list = (data.results || []).filter((x) => ['movie', 'tv', 'person'].includes(x.media_type)).slice(0, 7)
        setResults(list)
        setActive(-1)
        if (!list.length) {
          const trend = await fetch('/api/tmdb/trending/movie/week?language=en-US', { signal: controller.signal }).then((r) => r.json())
          setSuggestions(
            (trend.results || [])
              .map((x) => ({ title: x.title, id: x.id }))
              .sort((a, b) => similarity(b.title, q) - similarity(a.title, q))
              .filter((x) => similarity(x.title, q) > 1)
              .slice(0, 3)
          )
        } else {
          setSuggestions([])
        }
      } catch (err) {
        if (err.name !== 'AbortError') setResults([])
      } finally {
        setLoading(false)
      }
    }, 180)
    return () => { clearTimeout(timer); controller.abort() }
  }, [value])

  const showDropdown = () => {
    setRecent(readLibrary().recentSearches || [])
    setOpen(true)
  }

  const goSearch = (q) => {
    const clean = String(q || '').trim()
    if (!clean) return
    addRecentSearch(clean)
    setOpen(false)
    setActive(-1)
    router.push(`/searched/${encodeURIComponent(clean)}`)
  }

  const goItem = (item) => {
    const title = item.title || item.name
    addRecentSearch(title)
    if (item.media_type === 'person') {
      setOpen(false)
      setValue('')
      router.push(`/person/${item.id}`)
      return
    }
    rememberTitle(item.id, title)
    setOpen(false)
    setValue('')
    router.push(item.media_type === 'tv' ? `/tv/${item.id}` : `/details/${item.id}`)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); return }
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Enter' && active >= 0 && results[active]) {
      e.preventDefault()
      goItem(results[active])
    }
  }

  return (
    <nav className="site-nav">
      <div className="nav-inner">
        <Link href="/" className="brand" aria-label="Insane Movies home">
          <span className="brand-mark">IM</span>
          <span>Insane <span>Movies</span></span>
        </Link>

        <div className="nav-search-wrap" ref={wrapRef}>
          <form
            onSubmit={(e) => { e.preventDefault(); goSearch(value) }}
            className="nav-search"
            role="search"
          >
            <input
              type="text"
              placeholder="Search movies & series..."
              value={value}
              onFocus={showDropdown}
              onChange={(e) => { setValue(e.target.value); setOpen(true) }}
              onKeyDown={handleKeyDown}
              aria-label="Search"
              autoComplete="off"
            />
            {value && (
              <button
                type="button"
                onClick={() => { setValue(''); setResults([]); setSuggestions([]) }}
                aria-label="Clear search"
                style={{ background: 'none', border: 0, color: '#9aa8bc', cursor: 'pointer', padding: '0 6px' }}
              >
                <FiX />
              </button>
            )}
            <button type="submit" aria-label="Search"><FiSearch /></button>
          </form>

          {open && (
            <div className="search-dropdown">
              {!value.trim() ? (
                recent.length > 0 ? (
                  <>
                    <div className="search-dropdown-head" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Recent searches</span>
                      <button type="button" onClick={clearRecentSearches} style={{ background: 'none', border: 0, color: 'var(--muted)', fontSize: 11, cursor: 'pointer' }}>Clear</button>
                    </div>
                    {recent.map((q) => (
                      <button key={q} type="button" className="search-suggestion" style={{ width: '100%', background: 'none', border: 0, textAlign: 'left' }} onClick={() => goSearch(q)}>
                        <FiClock size={14} style={{ color: 'var(--muted)', margin: '0 10px' }} />
                        <div><strong>{q}</strong></div>
                      </button>
                    ))}
                  </>
                ) : (
                  <div className="search-dropdown-head">Start typing to search movies, series and people</div>
                )
              ) : (
                <>
                  {loading && <div className="search-dropdown-head">Searching...</div>}
                  {!loading && results.length === 0 && (
                    <div className="search-dropdown-head">
                      No matches for &ldquo;{value.trim()}&rdquo;
                      {suggestions.length > 0 && (
                        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, textTransform: 'none', letterSpacing: 0 }}>
                          <span>Did you mean:</span>
                          {suggestions.map((s) => (
                            <button key={s.id} type="button" className="chip" onClick={() => goSearch(s.title)}>{s.title}</button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {results.map((item, i) => {
                    const title = item.title || item.name
                    const poster = item.profile_path || item.poster_path
                    return (
                      <button
                        key={`${item.media_type}-${item.id}`}
                        type="button"
                        className={`search-suggestion ${active === i ? 'selected' : ''}`}
                        style={{ width: '100%', background: 'none', border: 0, textAlign: 'left' }}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => goItem(item)}
                      >
                        {poster ? (
                          <Image src={`https://image.tmdb.org/t/p/w92${poster}`} alt={title} width={40} height={58} />
                        ) : <div style={{ width: 40, height: 58, borderRadius: 6, background: '#223049', flex: '0 0 auto' }} />}
                        <div>
                          <strong>{title}</strong>
                          <span>{item.media_type === 'tv' ? 'TV Series' : item.media_type === 'movie' ? 'Movie' : 'Person'} · {getYear(item)}{item.vote_average ? ` · ★ ${item.vote_average.toFixed(1)}` : ''}</span>
                        </div>
                      </button>
                    )
                  })}
                  <button type="button" className="search-all" style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer' }} onClick={() => goSearch(value)}>
                    See all results for &ldquo;{value.trim()}&rdquo; →
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar
