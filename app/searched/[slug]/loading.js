import Navbar from '@/components/Navbar'
import { SkeletonSearch } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap search-page">
        <SkeletonSearch />
      </main>
    </div>
  )
}
