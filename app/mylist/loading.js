import Navbar from '@/components/Navbar'
import { SkeletonGrid } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Your personal library</div>
            <h1 className="section-title">My List &amp; activity</h1>
          </div>
        </div>
        <div className="library-tabs" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton-line shimmer" style={{ width: 110, height: 34, borderRadius: 999 }} />
          ))}
        </div>
        <SkeletonGrid count={10} />
      </main>
    </div>
  )
}
