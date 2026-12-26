'use client'
import React, { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { onLibraryChange, readLibrary } from '@/lib/watchlist'
import { rememberTitle } from '@/lib/tmdb'

const IMG = 'https://image.tmdb.org/t/p'
const COLORS = ['#f2b36a', '#7dd3c7', '#8fb7ff', '#c59bff', '#ff9b7a', '#9ad18b', '#f0a6c8', '#f2d06a', '#7fc8f2', '#f5a87f', '#a8d8a0', '#b6a8ff']

export default function SpinPage() {
  const [saved, setSaved] = useState([])
  const [includeFavorites, setIncludeFavorites] = useState(false)
  const [sampleSeed, setSampleSeed] = useState(0)
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [winner, setWinner] = useState(null)

  useEffect(() => {
    const sync = () => setSaved(readLibrary())
    sync()
    return onLibraryChange(sync)
  }, [])

  const allItems = useMemo(() => {
    const lib = saved
    const list = [
      ...Object.values(lib.watchlist || {}),
      ...(includeFavorites ? Object.values(lib.favorites || {}) : []),
    ]
    const unique = [...new Map(list.map((x) => [`${x.type}:${x.id}`, x])).values()]
    return unique.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
  }, [saved, includeFavorites])

  // Show up to 12 entries on the wheel for readable labels; reshuffle the slice on demand
  const wheelItems = useMemo(() => {
    if (allItems.length <= 12) return allItems
    const copy = [...allItems]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy.slice(0, 12)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allItems, sampleSeed])

  const spin = () => {
    if (spinning || wheelItems.length < 2) return
    const index = Math.floor(Math.random() * wheelItems.length)
    const angle = 360 / wheelItems.length
    const jitter = (Math.random() - 0.5) * angle * 0.5
    setSpinning(true)
    setWinner(null)
    setRotation(360 * 6 - index * angle + jitter)
    setTimeout(() => {
      setWinner(wheelItems[index])
      setSpinning(false)
    }, 4200)
  }

  const playHref = winner
    ? (winner.type === 'tv' ? `/playtv/${winner.id}?s=1&e=1` : `/playmovie/${winner.id}`)
    : ''
  const detailHref = winner
    ? (winner.type === 'tv' ? `/tv/${winner.id}` : `/details/${winner.id}`)
    : ''

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap spin-page">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Can&apos;t decide? Let your list decide</div>
            <h1 className="section-title">Spin my list</h1>
            <p className="section-subtitle">Add movies and series to My List, then spin the wheel to pick one for you.</p>
          </div>
          <Link href="/mylist" className="section-link">Manage My List →</Link>
        </div>

        {allItems.length === 0 ? (
          <div className="panel empty-state">
            <h2>Your list is empty</h2>
            <p>Save a few titles with the + button on any poster, then come back and spin.</p>
            <div className="details-actions" style={{ justifyContent: 'center', marginTop: 18 }}>
              <Link href="/" className="play-btn">Browse home</Link>
              <Link href="/browse" className="secondary-btn">Explore catalog</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="panel spin-controls">
              <label className="spin-toggle">
                <input
                  type="checkbox"
                  checked={includeFavorites}
                  onChange={(e) => { setIncludeFavorites(e.target.checked); setWinner(null); setRotation(0) }}
                />
                Include favorites too
              </label>
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                {wheelItems.length} of {allItems.length} saved {allItems.length === 1 ? 'title' : 'titles'} on the wheel
              </span>
              {allItems.length > 12 && (
                <button type="button" className="chip" onClick={() => { setSampleSeed((n) => n + 1); setWinner(null); setRotation(0) }}>
                  ↻ Shuffle wheel entries
                </button>
              )}
            </div>

            <div className="panel wheel-panel">
              <div className="wheel-wrap">
                <div className="wheel-pointer" aria-hidden="true" />
                <div className="wheel" style={{ transform: `rotate(${rotation}deg)` }}>
                  {wheelItems.map((item, i) => {
                    const angle = 360 / wheelItems.length
                    const half = (angle / 2) * Math.PI / 180
                    const x1 = (50 - 50 * Math.sin(half)).toFixed(2)
                    const x2 = (50 + 50 * Math.sin(half)).toFixed(2)
                    const y = (50 - 50 * Math.cos(half)).toFixed(2)
                    return (
                      <div
                        key={`${item.type}:${item.id}`}
                        className="wheel-segment"
                        style={{
                          background: COLORS[i % COLORS.length],
                          transform: `rotate(${i * angle}deg)`,
                          clipPath: `polygon(50% 50%, ${x1}% ${y}%, ${x2}% ${y}%)`,
                        }}
                      >
                        <span>{item.title}</span>
                      </div>
                    )
                  })}
                </div>
                <div className="wheel-hub">IM</div>
              </div>

              <div className="spin-side">
                <div className="eyebrow">Your pick</div>
                <h2 style={{ margin: '8px 0', fontSize: 26 }}>
                  {spinning ? 'Spinning...' : winner ? 'Wheel says: ' : wheelItems.length < 2 ? 'Add one more title' : 'Ready to spin?'}
                </h2>
                <button type="button" className="play-btn" onClick={spin} disabled={spinning || wheelItems.length < 2}>
                  {spinning ? 'Spinning...' : 'Spin the wheel'}
                </button>

                {winner && (
                  <div className="wheel-result" onClick={() => rememberTitle(winner.id, winner.title)}>
                    <div style={{ position: 'relative', width: 76, height: 114, borderRadius: 9, overflow: 'hidden', flex: '0 0 auto', background: '#223049' }}>
                      {winner.poster && <Image src={`${IMG}/w185${winner.poster}`} alt={winner.title} fill sizes="76px" />}
                    </div>
                    <div>
                      <strong style={{ display: 'block', fontSize: 19, color: '#f2f5f9' }}>{winner.title}</strong>
                      <span style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                        {winner.type === 'tv' ? 'TV Series' : 'Movie'}
                        {winner.year ? ` · ${winner.year}` : ''}
                        {winner.rating ? ` · ★ ${Number(winner.rating).toFixed(1)}` : ''}
                      </span>
                      <div className="details-actions" style={{ marginTop: 12 }}>
                        <Link href={playHref} className="play-btn" style={{ height: 36, padding: '0 14px' }}>Play now</Link>
                        <Link href={detailHref} className="secondary-btn" style={{ height: 36 }}>Details</Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <section className="details-section">
              <div className="section-head">
                <h2 className="section-title" style={{ fontSize: 20 }}>On the wheel</h2>
                <Link href="/mylist" className="section-link">Edit list →</Link>
              </div>
              <div className="taste-row">
                {wheelItems.map((item) => (
                  <span key={`${item.type}:${item.id}`} className="chip">{item.title}</span>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
