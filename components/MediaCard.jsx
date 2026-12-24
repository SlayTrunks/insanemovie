'use client'
import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FaPlay } from 'react-icons/fa'
import { rememberTitle } from '@/lib/tmdb'
import WatchlistButton from './WatchlistButton'

const getYear = (item, type) => {
  const date = item.release_date || item.first_air_date
  return date ? String(date).slice(0, 4) : '—'
}

export default function MediaCard({ item, type = 'movie', rank }) {
  const router = useRouter()
  const title = item.title || item.name || 'Untitled'
  const href = type === 'tv' ? `/tv/${item.id}` : `/details/${item.id}`
  const poster = item.poster_path || item.backdrop_path
  const meta = {
    title,
    poster: item.poster_path || null,
    backdrop: item.backdrop_path || null,
    year: getYear(item, type),
    rating: item.vote_average || null,
    genres: item.genre_ids || [],
  }

  return (
    <Link
      href={href}
      className="media-card"
      onMouseEnter={() => router.prefetch(href)}
      onClick={() => rememberTitle(item.id, title)}
    >
      <div className="media-poster">
        {poster ? (
          <Image
            src={`https://image.tmdb.org/t/p/w500${poster}`}
            alt={title}
            fill
            sizes="(max-width: 700px) 50vw, (max-width: 1100px) 25vw, 220px"
            loading="lazy"
          />
        ) : (
          <div className="poster-fallback">No image available</div>
        )}

        {rank != null ? (
          <div className="media-rank">{rank}</div>
        ) : (
          <div className="media-rating">★ {item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</div>
        )}

        <WatchlistButton type={type} id={item.id} meta={meta} />

        {item.backdrop_path && (
          <Image
            className="media-hover-backdrop"
            src={`https://image.tmdb.org/t/p/w500${item.backdrop_path}`}
            alt=""
            fill
            sizes="(max-width: 700px) 50vw, 220px"
            loading="lazy"
          />
        )}
        <div className="media-overlay">
          <span><FaPlay size={12} /> View details</span>
          {item.overview && <p>{item.overview.slice(0, 110)}{item.overview.length > 110 ? '…' : ''}</p>}
        </div>
      </div>
      <div className="media-meta">
        <h3>{title}</h3>
        <p>{getYear(item, type)}{type === 'tv' ? ' · Series' : ' · Movie'}</p>
      </div>
    </Link>
  )
}
