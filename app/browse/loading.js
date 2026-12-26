import Navbar from '@/components/Navbar'
import { SkeletonFilters, SkeletonGrid } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Explore the catalog</div>
            <h1 className="section-title">Browse &amp; discover</h1>
          </div>
        </div>
        <SkeletonFilters />
        <SkeletonGrid count={12} />
      </main>
    </div>
  )
}
