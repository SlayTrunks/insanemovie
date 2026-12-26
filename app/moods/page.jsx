import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { FaArrowRight } from 'react-icons/fa'

const MOODS = [
  { id: 'feelgood', label: 'Feel-good', type: 'movie', note: 'Easy comedies and warm family picks when you just want a good time.', accent: '#f2b36a' },
  { id: 'mindbending', label: 'Mind-bending', type: 'movie', note: 'Mysteries, sci-fi and thrillers that keep you guessing.', accent: '#8fb7ff' },
  { id: 'action', label: 'Action rush', type: 'movie', note: 'Big set pieces, fast pacing, high energy.', accent: '#ff9b7a' },
  { id: 'scifi', label: 'Sci-fi worlds', type: 'movie', note: 'Future tech, strange worlds, and big ideas.', accent: '#7dd3c7' },
  { id: 'romance', label: 'Date night', type: 'movie', note: 'Romance picks for an easy watch together.', accent: '#f0a6c8' },
  { id: 'horror', label: 'Late-night horror', type: 'movie', note: 'Scary, tense, and best watched after dark.', accent: '#c59bff' },
  { id: 'short', label: 'Under 100 min', type: 'movie', note: 'Great stories that don’t take all night.', accent: '#9ad18b' },
  { id: 'gems', label: 'Hidden gems', type: 'movie', note: 'Highly rated titles that aren’t overplayed.', accent: '#f2d06a' },
  { id: 'family', label: 'Family night', type: 'movie', note: 'Animation and family-friendly adventures.', accent: '#7fc8f2' },
  { id: 'binge', label: 'Binge-worthy series', type: 'tv', note: 'Popular shows worth settling into.', accent: '#f2b36a' },
]

export const metadata = {
  title: 'Watch by mood',
  description: 'Quick picks for every mood — find something to watch fast.',
}

export default function MoodsPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap">
        <div className="section-head" style={{ marginTop: 24 }}>
          <div>
            <div className="eyebrow">Quick picks</div>
            <h1 className="section-title">Watch by mood</h1>
            <p className="section-subtitle">Not sure what to watch? Pick a vibe and jump straight in.</p>
          </div>
          <Link href="/browse" className="section-link">All filters →</Link>
        </div>

        <div className="mood-grid">
          {MOODS.map((mood) => (
            <Link
              key={mood.id}
              href={`/browse?type=${mood.type}&mood=${mood.id}`}
              className="panel mood-card"
              style={{ '--mood-accent': mood.accent }}
            >
              <div className="mood-card-top">
                <span className="mood-dot" aria-hidden="true" />
                <span className="mood-type">{mood.type === 'tv' ? 'TV Series' : 'Movies'}</span>
              </div>
              <h2>{mood.label}</h2>
              <p>{mood.note}</p>
              <span className="mood-cta">Explore picks <FaArrowRight size={12} /></span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
