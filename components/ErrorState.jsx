'use client'
import React from 'react'

export default function ErrorState({ title = 'Something went wrong', message = 'Could not load this content. Please try again.', onRetry }) {
  return (
    <div className="panel empty-state error-state">
      <strong>{title}</strong>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="secondary-btn" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
