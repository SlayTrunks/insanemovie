import Navbar from '@/components/Navbar'
import { SkeletonGrid } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">What is coming up</div>
            <h1 className="section-title">Release calendar</h1>
          </div>
        </div>
        <div className="library-tabs" aria-hidden="true">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="skeleton-line shimmer" style={{ width: 100, height: 34, borderRadius: 999 }} />
          ))}
        </div>
        <div className="skeleton-line shimmer" style={{ width: 240, height: 20, marginBottom: 18 }} />
        <SkeletonGrid count={8} />
      </main>
    </div>
  )
}
