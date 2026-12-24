import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FaArrowLeft, FaPlay } from 'react-icons/fa'
import Navbar from '@/components/Navbar'
import { tmdbServer, imgUrl } from '@/lib/tmdbServer'

const IMG = 'https://image.tmdb.org/t/p'

export async function generateMetadata({ params }) {
  const data = await tmdbServer(`/collection/${params.id}?language=en-US`)
  if (!data?.id) return { title: 'Collection not found' }
  return {
    title: `${data.name} (in order)`,
    description: data.overview?.slice(0, 160) || `Watch every film in ${data.name} in release order.`,
    openGraph: { images: imgUrl(data.backdrop_path, 'w1280') ? [imgUrl(data.backdrop_path, 'w1280')] : [] },
  }
}

export default async function CollectionPage({ params }) {
  const data = await tmdbServer(`/collection/${params.id}?language=en-US`)
  if (!data?.id) notFound()

  const parts = [...(data.parts || [])].sort((a, b) => (a.release_date || '').localeCompare(b.release_date || ''))

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap details-page">
        <Link href="/" className="back-link"><FaArrowLeft size={12} /> Back to home</Link>

        <section className="details-hero">
          <div className="details-backdrop">
            {data.backdrop_path && <Image className="bg" src={`${IMG}/original${data.backdrop_path}`} alt="" fill sizes="100vw" priority />}
            <div className="details-content">
              <div>
                {data.poster_path ? (
                  <Image className="details-poster" src={`${IMG}/w500${data.poster_path}`} alt={data.name} width={260} height={390} priority />
                ) : <div className="details-poster" />}
              </div>
              <div className="details-info">
                <div className="eyebrow">Franchise · Watch in order</div>
                <h1 className="details-title">{data.name}</h1>
                <div className="meta-row"><span className="meta-pill">{parts.length} movies</span></div>
                <p className="details-overview">{data.overview || 'Every film in this collection, in release order.'}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="details-section">
          <div className="section-head"><h2 className="section-title" style={{ fontSize: 24 }}>Release order</h2></div>
          <div className="episode-cards">
            {parts.map((movie, i) => (
              <Link key={movie.id} href={`/details/${movie.id}`} className="episode-card">
                <div className="episode-still">
                  {movie.backdrop_path && <Image src={`${IMG}/w300${movie.backdrop_path}`} alt={movie.title} fill sizes="140px" loading="lazy" />}
                </div>
                <div className="episode-body">
                  <strong>{i + 1}. {movie.title}</strong>
                  <span className="episode-sub">
                    {movie.release_date ? new Date(movie.release_date).getFullYear() : ''}
                    {movie.vote_average ? ` · ★ ${movie.vote_average.toFixed(1)}` : ''}
                  </span>
                  <p>{movie.overview || 'No description available.'}</p>
                  <span className="text-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                    <FaPlay size={10} /> Details &amp; play
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
