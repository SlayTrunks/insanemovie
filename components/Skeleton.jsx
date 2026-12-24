import React from 'react'

export function SkeletonCard() {
  return (
    <div className="media-card skeleton-card" aria-hidden="true">
      <div className="media-poster shimmer" />
      <div className="media-meta">
        <div className="skeleton-line shimmer" style={{ width: '85%' }} />
        <div className="skeleton-line shimmer" style={{ width: '45%', marginTop: 8 }} />
      </div>
    </div>
  )
}

export function SkeletonGrid({ count = 12 }) {
  return (
    <div className="media-grid">
      {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  )
}

export function SkeletonList({ count = 4 }) {
  return (
    <div className="skeleton-list">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton-row shimmer" />
      ))}
    </div>
  )
}
