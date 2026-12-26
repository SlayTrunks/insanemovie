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

export function SkeletonFilters() {
  return (
    <div className="panel browse-controls" aria-hidden="true">
      <div className="filter-row">
        <div className="skeleton-line shimmer" style={{ width: 70, height: 12 }} />
        <div className="skeleton-line shimmer" style={{ width: 90, height: 32, borderRadius: 999 }} />
        <div className="skeleton-line shimmer" style={{ width: 90, height: 32, borderRadius: 999 }} />
      </div>
      <div className="filter-row">
        <div className="skeleton-line shimmer" style={{ width: 70, height: 12 }} />
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton-line shimmer" style={{ width: 72 + i * 6, height: 32, borderRadius: 999 }} />
        ))}
      </div>
    </div>
  )
}

export function SkeletonDetails() {
  return (
    <div aria-hidden="true">
      <div className="panel" style={{ padding: 24, marginBottom: 24 }}>
        <div className="details-content" style={{ minHeight: 'auto' }}>
          <div className="details-poster shimmer" style={{ height: 390 }} />
          <div style={{ display: 'grid', gap: 14, alignContent: 'start', paddingTop: 10 }}>
            <div className="skeleton-line shimmer" style={{ width: 90, height: 12 }} />
            <div className="skeleton-line shimmer" style={{ width: '70%', height: 42 }} />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="skeleton-line shimmer" style={{ width: 90, height: 34, borderRadius: 999 }} />
              ))}
            </div>
            <div className="skeleton-line shimmer" style={{ width: '100%', height: 14 }} />
            <div className="skeleton-line shimmer" style={{ width: '100%', height: 14 }} />
            <div className="skeleton-line shimmer" style={{ width: '75%', height: 14 }} />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              <div className="skeleton-line shimmer" style={{ width: 140, height: 44, borderRadius: 10 }} />
              <div className="skeleton-line shimmer" style={{ width: 140, height: 44, borderRadius: 10 }} />
              <div className="skeleton-line shimmer" style={{ width: 140, height: 44, borderRadius: 10 }} />
            </div>
          </div>
        </div>
      </div>
      <div className="details-body">
        <div className="panel info-panel"><div className="skeleton-line shimmer" style={{ width: 120, height: 20, marginBottom: 16 }} /><SkeletonList count={3} /></div>
        <div className="panel info-panel"><div className="skeleton-line shimmer" style={{ width: 100, height: 20, marginBottom: 16 }} /><SkeletonList count={4} /></div>
      </div>
    </div>
  )
}

export function SkeletonPlayer() {
  return (
    <div className="watch-layout" aria-hidden="true">
      <section className="panel player-panel">
        <div className="player-header">
          <div style={{ display: 'grid', gap: 10, width: '100%' }}>
            <div className="skeleton-line shimmer" style={{ width: 90, height: 12 }} />
            <div className="skeleton-line shimmer" style={{ width: '45%', height: 34 }} />
            <div className="skeleton-line shimmer" style={{ width: '30%', height: 14 }} />
          </div>
        </div>
        <div className="player-box"><div className="player-frame shimmer" style={{ border: 0 }} /></div>
      </section>
      <aside className="panel rail-panel">
        <div className="skeleton-line shimmer" style={{ width: 140, height: 20, marginBottom: 16 }} />
        <SkeletonList count={5} />
      </aside>
    </div>
  )
}

export function SkeletonSearch() {
  return (
    <div aria-hidden="true">
      <div className="skeleton-line shimmer" style={{ width: 260, height: 34, marginBottom: 10 }} />
      <div className="skeleton-line shimmer" style={{ width: 180, height: 14, marginBottom: 24 }} />
      <div className="search-list">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="panel search-card">
            <div className="search-poster shimmer" />
            <div className="search-body" style={{ width: '100%' }}>
              <div className="skeleton-line shimmer" style={{ width: 70, height: 10, marginBottom: 12 }} />
              <div className="skeleton-line shimmer" style={{ width: '55%', height: 22, marginBottom: 10 }} />
              <div className="skeleton-line shimmer" style={{ width: 120, height: 12, marginBottom: 14 }} />
              <div className="skeleton-line shimmer" style={{ width: '100%', height: 12, marginBottom: 8 }} />
              <div className="skeleton-line shimmer" style={{ width: '80%', height: 12 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
