import React from 'react'
import { SkeletonGrid } from './Skeleton'

const Loading = () => (
  <div role="status" aria-live="polite" aria-label="Loading titles">
    <SkeletonGrid count={12} />
  </div>
)

export default Loading
