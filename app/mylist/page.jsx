'use client'
import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { FaHeart, FaStar, FaTrash } from 'react-icons/fa'
import Navbar from '@/components/Navbar'
import MediaCard from '@/components/MediaCard'
import { getTasteGenres, onLibraryChange, readLibrary, removeHistory } from '@/lib/watchlist'
import { fetchTmdb } from '@/lib/tmdb'

const GENRE_NAMES = {}

export default function MyListPage() {
  const [tab, setTab] = useState('watchlist')
  const [library, setLibrary] = useState({ watchlist: {}, favorites: {}, ratings: {}, history: {} })
  const [genreNames, setGenreNames] = useState(GENRE_NAMES)
  const [taste, setTaste] = useState([])

  useEffect(() => {
    const sync = () => {
      setLibrary(readLibrary())
      setTaste(getTasteGenres())
    }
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
      })
      .catch(() => {})
  }, [])

  const watchlist = Object.values(library.watchlist || {}).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
  const favorites = Object.values(library.favorites || {}).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
  const ratings = Object.values(library.ratings || {}).sort((a, b) => (b.ratedAt || 0) - (a.ratedAt || 0))
  const history = Object.values(library.history || {}).sort((a, b) => (b.watchedAt || 0) - (a.watchedAt || 0))

  const asCard = (item) => ({
    id: item.id,
    [item.type === 'tv' ? 'name' : 'title']: item.title,
    poster_path: item.poster,
    vote_average: item.rating,
    first_air_date: item.year ? `${item.year}-01-01` : null,
    release_date: item.year ? `${item.year}-01-01` : null,
  })

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Your personal library</div>
            <h1 className="section-title">My List &amp; activity</h1>
          </div>
          {watchlist.length > 0 && (
            <Link href="/spin" className="play-btn" style={{ textDecoration: 'none' }}>
              🎡 Spin my list
            </Link>
          )}
        </div>

        {taste.length > 0 && (
          <div className="panel browse-controls" style={{ marginBottom: 22 }}>
            <div className="filter-row">
              <span className="filter-label">Your taste</span>
              <div className="taste-row">
                {taste.map((id) => genreNames[id] && <span key={id} className="chip active">{genreNames[id]}</span>)}
              </div>
            </div>
          </div>
        )}

        <div className="library-tabs">
          {[
            ['watchlist', `My List (${watchlist.length})`],
            ['favorites', `Favorites (${favorites.length})`],
            ['rated', `Rated (${ratings.length})`],
            ['history', `Watch history (${history.length})`],
          ].map(([key, label]) => (
            <button key={key} type="button" className={`chip ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'watchlist' && (watchlist.length ? (
          <div className="media-grid">
            {watchlist.map((item) => (
              <MediaCard key={`${item.type}:${item.id}`} item={asCard(item)} type={item.type} />
            ))}
          </div>
        ) : <Empty tab="watchlist" />)}

        {tab === 'favorites' && (favorites.length ? (
          <div className="media-grid">
            {favorites.map((item) => (
              <MediaCard key={`${item.type}:${item.id}`} item={asCard(item)} type={item.type} />
            ))}
          </div>
        ) : <Empty tab="favorites" />)}

        {tab === 'rated' && (ratings.length ? (
          <div className="media-grid">
            {ratings.map((item) => (
              <div key={`${item.type}:${item.id}`} className="panel" style={{ padding: 12, borderRadius: 14 }}>
                <Link href={item.type === 'tv' ? `/tv/${item.id}` : `/details/${item.id}`} className="media-card">
                  <div className="media-poster" style={{ aspectRatio: '2 / 3', position: 'relative', borderRadius: 10, overflow: 'hidden' }}>
                    {item.poster && <Image src={`https://image.tmdb.org/t/p/w342${item.poster}`} alt={item.title} fill sizes="180px" />}
                    <div className="media-rank" style={{ fontSize: 24 }}>{item.score}/5</div>
                  </div>
                  <div className="media-meta"><h3>{item.title}</h3><p>Your rating <FaStar size={11} style={{ color: '#f2b36a', display: 'inline' }} /></p></div>
                </Link>
              </div>
            ))}
          </div>
        ) : <Empty tab="rated" />)}

        {tab === 'history' && (history.length ? (
          <div className="search-list">
            {history.map((item) => (
              <article key={`${item.type}:${item.id}`} className="panel search-card">
                <div className="search-body">
                  <span className="search-type">{item.type === 'tv' ? 'TV Series' : 'Movie'}</span>
                  <h2>{item.title}</h2>
                  <div className="search-meta">{new Date(item.watchedAt).toLocaleDateString()}</div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                    <Link className="text-link" href={item.type === 'tv' ? `/tv/${item.id}` : `/details/${item.id}`}>View details →</Link>
                    <button
                      type="button"
                      className="text-link"
                      style={{ background: 'none', border: 0, cursor: 'pointer', color: '#9aa8bc' }}
                      onClick={() => removeHistory(item.type, item.id)}
                    >
                      <FaTrash size={12} /> Remove from history
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <Empty tab="history" />)}
      </main>
    </div>
  )
}

function Empty({ tab }) {
  const text = {
    watchlist: 'Your My List is empty. Tap the + on any poster to save it here.',
    favorites: 'No favorites yet. Heart a movie or series on its details page.',
    rated: 'Give a title 1–5 stars on its details page to build your ratings.',
    history: 'Titles you open will appear in your watch history.',
  }[tab]
  return (
    <div className="panel library-empty">
      <h2>{tab === 'watchlist' ? 'Nothing saved yet' : 'Nothing here yet'}</h2>
      <p>{text}</p>
      <Link href="/" className="play-btn">Explore titles</Link>
    </div>
  )
}
