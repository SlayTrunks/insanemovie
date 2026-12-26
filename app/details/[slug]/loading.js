import Navbar from '@/components/Navbar'
import { SkeletonDetails } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap details-page">
        <div className="skeleton-line shimmer" style={{ width: 110, height: 14, marginBottom: 22 }} aria-hidden="true" />
        <SkeletonDetails />
      </main>
    </div>
  )
}
