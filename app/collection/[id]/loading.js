import Navbar from '@/components/Navbar'
import { SkeletonList } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap details-page">
        <div className="skeleton-line shimmer" style={{ width: 110, height: 14, marginBottom: 22 }} aria-hidden="true" />
        <div className="panel" style={{ padding: 24, marginBottom: 24 }}>
          <div className="details-content" style={{ minHeight: 'auto' }}>
            <div className="details-poster shimmer" style={{ height: 390 }} />
            <div style={{ display: 'grid', gap: 14, alignContent: 'start', paddingTop: 10 }}>
              <div className="skeleton-line shimmer" style={{ width: 120, height: 12 }} />
              <div className="skeleton-line shimmer" style={{ width: '65%', height: 40 }} />
              <div className="skeleton-line shimmer" style={{ width: 90, height: 32, borderRadius: 999 }} />
              <div className="skeleton-line shimmer" style={{ width: '90%', height: 14 }} />
              <div className="skeleton-line shimmer" style={{ width: '70%', height: 14 }} />
            </div>
          </div>
        </div>
        <div className="skeleton-line shimmer" style={{ width: 160, height: 24, marginBottom: 16 }} />
        <SkeletonList count={6} />
      </main>
    </div>
  )
}
