import { SkeletonPlayer } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="theater-page">
      <div className="theater-topbar">
        <div className="skeleton-line shimmer" style={{ width: 84, height: 30, borderRadius: 999 }} aria-hidden="true" />
        <div className="skeleton-line shimmer" style={{ width: 200, height: 18 }} aria-hidden="true" />
      </div>
      <div className="theater-body">
        <div className="theater-stage">
          <SkeletonPlayer />
        </div>
      </div>
    </div>
  )
}
