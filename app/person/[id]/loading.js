import Navbar from '@/components/Navbar'
import { SkeletonDetails, SkeletonGrid } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap details-page">
        <div className="skeleton-line shimmer" style={{ width: 110, height: 14, marginBottom: 22 }} aria-hidden="true" />
        <SkeletonDetails />
        <div style={{ marginTop: 28 }}>
          <div className="skeleton-line shimmer" style={{ width: 160, height: 24, marginBottom: 16 }} aria-hidden="true" />
          <SkeletonGrid count={8} />
        </div>
      </main>
    </div>
  )
}
