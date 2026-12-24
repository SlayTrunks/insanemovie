import { notFound } from 'next/navigation'
import DetailsView from '@/components/DetailsView'
import { tmdbServer, imgUrl } from '@/lib/tmdbServer'

const Q = '?language=en-US'

export async function generateMetadata({ params }) {
  const show = await tmdbServer(`/tv/${params.slug}${Q}`)
  if (!show?.id) return { title: 'Series not found' }
  const description = show.overview?.slice(0, 160) || `Watch ${show.name} on Insane Movies.`
  return {
    title: show.name,
    description,
    openGraph: {
      title: `${show.name} · Insane Movies`,
      description,
      images: imgUrl(show.backdrop_path, 'w1280') ? [imgUrl(show.backdrop_path, 'w1280')] : [],
      type: 'video.tv_show',
    },
  }
}

export default async function Page({ params }) {
  const id = params.slug
  const [details, videos, credits, similar, reviews, providers] = await Promise.all([
    tmdbServer(`/tv/${id}${Q}`),
    tmdbServer(`/tv/${id}/videos${Q}`),
    tmdbServer(`/tv/${id}/credits${Q}`),
    tmdbServer(`/tv/${id}/similar${Q}`),
    tmdbServer(`/tv/${id}/reviews${Q}`),
    tmdbServer(`/tv/${id}/watch/providers`),
  ])

  if (!details?.id) notFound()

  const firstSeason = (details.seasons || []).find((s) => s.season_number > 0) || details.seasons?.[0]
  const seasonNumber = firstSeason?.season_number ?? 1
  const seasonData = await tmdbServer(`/tv/${id}/season/${seasonNumber}${Q}`)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    name: details.name,
    description: details.overview,
    image: imgUrl(details.poster_path, 'w500'),
    numberOfSeasons: details.number_of_seasons,
    aggregateRating: details.vote_count > 0
      ? { '@type': 'AggregateRating', ratingValue: details.vote_average, ratingCount: details.vote_count }
      : undefined,
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <DetailsView
        type="tv"
        details={details}
        videos={videos}
        credits={credits}
        similar={similar}
        reviews={reviews}
        providers={providers}
        initialSeason={seasonNumber}
        initialSeasonData={seasonData}
      />
    </>
  )
}
