import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FaArrowLeft } from 'react-icons/fa'
import Navbar from '@/components/Navbar'
import { tmdbServer, imgUrl } from '@/lib/tmdbServer'

const IMG = 'https://image.tmdb.org/t/p'

export async function generateMetadata({ params }) {
  const person = await tmdbServer(`/person/${params.id}?language=en-US`)
  if (!person?.id) return { title: 'Person not found' }
  const description = person.biography?.slice(0, 160) || `Explore movies and shows featuring ${person.name}.`
  return {
    title: person.name,
    description,
    openGraph: {
      title: `${person.name} · Insane Movies`,
      description,
      images: imgUrl(person.profile_path, 'w500') ? [imgUrl(person.profile_path, 'w500')] : [],
    },
  }
}

export default async function PersonPage({ params }) {
  const [person, credits] = await Promise.all([
    tmdbServer(`/person/${params.id}?language=en-US`),
    tmdbServer(`/person/${params.id}/combined_credits?language=en-US`),
  ])
  if (!person?.id) notFound()

  const cast = (credits?.cast || [])
    .filter((item) => item.poster_path && (item.title || item.name))
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))

  const crew = (credits?.crew || [])
    .filter((item) => item.poster_path && (item.title || item.name) && ['Director', 'Creator', 'Writer', 'Executive Producer'].includes(item.job))

  const seen = new Set()
  const knownFor = []
  for (const item of [...cast, ...crew]) {
    const key = `${item.media_type}:${item.id}`
    if (seen.has(key)) continue
    seen.add(key)
    knownFor.push(item)
    if (knownFor.length >= 24) break
  }

  const directing = crew.filter((c) => c.job === 'Director')
  const topMovies = knownFor.filter((i) => i.media_type === 'movie').slice(0, 12)
  const topTv = knownFor.filter((i) => i.media_type === 'tv').slice(0, 12)

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap details-page">
        <Link href="/" className="back-link"><FaArrowLeft size={12} /> Back to home</Link>

        <section className="details-hero">
          <div className="details-backdrop">
            <div className="details-content">
              <div>
                {person.profile_path ? (
                  <Image className="details-poster" src={`${IMG}/w500${person.profile_path}`} alt={person.name} width={260} height={390} priority />
                ) : (
                  <div className="details-poster" style={{ display: 'grid', placeItems: 'center', color: '#9aa8bc' }}>No photo</div>
                )}
              </div>
              <div className="details-info">
                <div className="eyebrow">{person.known_for_department || 'Person'}</div>
                <h1 className="details-title">{person.name}</h1>
                <div className="meta-row">
                  {person.birthday && <span className="meta-pill">Born {person.birthday}</span>}
                  {person.place_of_birth && <span className="meta-pill">{person.place_of_birth}</span>}
                  {person.popularity ? <span className="meta-pill">Popularity {Math.round(person.popularity)}</span> : null}
                </div>
                <p className="details-overview">{person.biography || 'No biography available.'}</p>
                <div className="fact-list" style={{ marginTop: 18 }}>
                  {directing.length > 0 && <div className="fact"><span>Directing credits</span><strong>{directing.length}</strong></div>}
                  <div className="fact"><span>Acting credits</span><strong>{cast.length}</strong></div>
                  {topTv.length > 0 && <div className="fact"><span>TV credits</span><strong>{topTv.length}+</strong></div>}
                </div>
              </div>
            </div>
          </div>
        </section>

        {topMovies.length > 0 && (
          <section className="details-section">
            <div className="section-head"><h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>Movies</h2></div>
            <div className="media-grid">
              {topMovies.map((item) => (
                <Link key={`m-${item.id}`} href={`/details/${item.id}`} className="media-card">
                  <div className="media-poster">
                    <Image src={`${IMG}/w500${item.poster_path}`} alt={item.title || item.name} fill sizes="(max-width: 700px) 50vw, 200px" loading="lazy" />
                    <div className="media-rating">★ {item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</div>
                  </div>
                  <div className="media-meta">
                    <h3>{item.title || item.name}</h3>
                    <p>{(item.release_date || '').slice(0, 4) || '—'}{item.character ? ` · as ${item.character}` : item.job ? ` · ${item.job}` : ''}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {topTv.length > 0 && (
          <section className="details-section">
            <div className="section-head"><h2 className="section-title" style={{ fontSize: 'clamp(20px,2.2vw,26px)' }}>TV series</h2></div>
            <div className="media-grid">
              {topTv.map((item) => (
                <Link key={`t-${item.id}`} href={`/tv/${item.id}`} className="media-card">
                  <div className="media-poster">
                    <Image src={`${IMG}/w500${item.poster_path}`} alt={item.name || item.title} fill sizes="(max-width: 700px) 50vw, 200px" loading="lazy" />
                    <div className="media-rating">★ {item.vote_average ? item.vote_average.toFixed(1) : 'N/A'}</div>
                  </div>
                  <div className="media-meta">
                    <h3>{item.name || item.title}</h3>
                    <p>{(item.first_air_date || '').slice(0, 4) || '—'}{item.character ? ` · as ${item.character}` : item.job ? ` · ${item.job}` : ''}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
