'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import { FaArrowLeft, FaBars } from 'react-icons/fa'

export default function TheaterFrame({
  title,
  subtitle = '',
  backdrop,
  backHref,
  sidebarLabel = 'Sidebar',
  iframeRef,
  iframeKey,
  src,
  iframeTitle,
  onLoad,
  wontPlay,
  wontPlayHeading = "This title isn't playing right now",
  wontPlayMessage = 'Try again in a moment or check back later.',
  onRetry,
  resumeNotice,
  onDismissResume,
  actions,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="theater-page">
      {backdrop && (
        <div
          className="theater-ambient"
          style={{ backgroundImage: `url(https://image.tmdb.org/t/p/w1280${backdrop})` }}
          aria-hidden="true"
        />
      )}

      <header className="theater-topbar">
        <Link href={backHref} className="theater-back" aria-label="Back to details">
          <FaArrowLeft size={13} /> <span>Back</span>
        </Link>
        <div className="theater-title">
          <h1>{title}</h1>
          {subtitle && <span>{subtitle}</span>}
        </div>
        <div className="theater-tools">
          {actions && <div className="theater-actions">{actions}</div>}
          {children && (
            <button
              type="button"
              className={`theater-btn ${sidebarOpen ? 'active' : ''}`}
              onClick={() => setSidebarOpen((v) => !v)}
              aria-expanded={sidebarOpen}
            >
              <FaBars size={12} /> {sidebarOpen ? 'Hide' : sidebarLabel}
            </button>
          )}
        </div>
      </header>

      <div className={`theater-body ${sidebarOpen && children ? 'with-sidebar' : ''}`}>
        <div className="theater-stage">
          <div className="theater-frame-box">
            <iframe
              ref={iframeRef}
              key={iframeKey}
              src={src}
              title={iframeTitle}
              allowFullScreen
              allow="encrypted-media; autoplay; picture-in-picture"
              onLoad={onLoad}
            />
            {wontPlay && (
              <div className="player-status-overlay">
                <div>
                  <h3>{wontPlayHeading}</h3>
                  <p>{wontPlayMessage}</p>
                  <button type="button" className="play-btn" onClick={onRetry}>Retry player</button>
                </div>
              </div>
            )}
            {resumeNotice && (
              <div className="theater-toast">
                <span className="theater-resume">
                  {resumeNotice}
                  <button type="button" onClick={onDismissResume} aria-label="Dismiss">×</button>
                </span>
              </div>
            )}
          </div>
        </div>

        {sidebarOpen && children && <aside className="theater-sidebar panel">{children}</aside>}
      </div>
    </div>
  )
}
