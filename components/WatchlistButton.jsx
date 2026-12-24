'use client'
import React, { useEffect, useState } from 'react'
import { FaHeart, FaPlus, FaCheck } from 'react-icons/fa'
import { hasItem, onLibraryChange, toggleItem } from '@/lib/watchlist'

export default function WatchlistButton({ type, id, meta = {}, variant = 'icon', label }) {
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSaved(hasItem('watchlist', type, id))
    return onLibraryChange(() => setSaved(hasItem('watchlist', type, id)))
  }, [type, id])

  const handleClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const added = toggleItem('watchlist', type, id, meta)
    setSaved(added)
  }

  if (variant === 'button') {
    return (
      <button
        type="button"
        className={`secondary-btn watchlist-action ${saved ? 'active' : ''}`}
        onClick={handleClick}
        aria-pressed={saved}
      >
        {saved ? <FaCheck size={14} /> : <FaPlus size={14} />}
        {label || (saved ? 'In My List' : 'Add to My List')}
      </button>
    )
  }

  return (
    <button
      type="button"
      className={`card-watchlist-btn ${saved ? 'active' : ''}`}
      onClick={handleClick}
      title={saved ? 'Remove from My List' : 'Add to My List'}
      aria-label={saved ? 'Remove from My List' : 'Add to My List'}
      aria-pressed={saved}
    >
      {saved ? <FaHeart size={14} /> : <FaPlus size={14} />}
    </button>
  )
}
