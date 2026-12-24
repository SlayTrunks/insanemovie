import { notFound } from 'next/navigation'
import DetailsView from '@/components/DetailsView'
import { tmdbServer, imgUrl } from '@/lib/tmdbServer'

const Q = '?language=en-US'

export async function generateMetadata({ params }) {
  const movie = await tmdbServer(`/movie/${params.slug}${Q}`)
  if (!movie?.id) return { title: 'Movie not found' }
  const description = movie.overview?.slice(0, 160) || `Watch ${movie.title} on Insane Movies.`
  return {
    title: movie.title,
    description,
    openGraph: {
      title: `${movie.title} · Insane Movies`,
      description,
      images: imgUrl(movie.backdrop_path, 'w1280') ? [imgUrl(movie.backdrop_path, 'w1280')] : [],
      type: 'video.movie',
    },
  }
}

export default async function Page({ params }) {
  const id = params.slug
  const [details, videos, credits, similar, reviews, providers] = await Promise.all([
    tmdbServer(`/movie/${id}${Q}`),
    tmdbServer(`/movie/${id}/videos${Q}`),
    tmdbServer(`/movie/${id}/credits${Q}`),
    tmdbServer(`/movie/${id}/similar${Q}`),
    tmdbServer(`/movie/${id}/reviews${Q}`),
    tmdbServer(`/movie/${id}/watch/providers`),
  ])

  if (!details?.id) notFound()

  const collection = details.belongs_to_collection
    ? await tmdbServer(`/collection/${details.belongs_to_collection.id}${Q}`)
    : null

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: details.title,
    description: details.overview,
    datePublished: details.release_date,
    image: imgUrl(details.poster_path, 'w500'),
    aggregateRating: details.vote_count > 0
      ? { '@type': 'AggregateRating', ratingValue: details.vote_average, ratingCount: details.vote_count }
      : undefined,
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <DetailsView
        type="movie"
        details={details}
        videos={videos}
        credits={credits}
        similar={similar}
        reviews={reviews}
        providers={providers}
        collection={collection}
      />
    </>
  )
}
