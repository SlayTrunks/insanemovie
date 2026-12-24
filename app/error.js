'use client'
import ErrorState from '@/components/ErrorState'

export default function GlobalError({ reset }) {
  return (
    <div className="page-shell" style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 32 }}>
      <ErrorState
        title="Something broke on this page"
        message="We hit an unexpected error. Retrying usually fixes it."
        onRetry={() => reset()}
      />
    </div>
  )
}
