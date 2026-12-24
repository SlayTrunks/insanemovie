// Streaming aggregators: each pools multiple sources behind one TMDB-based embed URL.
const VIDRIFT_PARAMS = [
  'brandColor=f2b36a',
  'download=1',
  'autoskip=1',
  'autoplay=0',
  'autonext=0',
  'hide=title,pausecard',
].join('&')

export const AGGREGATORS = [
  {
    id: 'vidrift',
    name: 'VidRift (auto-failover)',
    hasDownload: true,
    movie: (id) => `https://embed.vidrift.net/embed/movie/${id}?${VIDRIFT_PARAMS}`,
    tv: (id, s, e) => `https://embed.vidrift.net/embed/tv/${id}/${s}/${e}?${VIDRIFT_PARAMS}`,
  },
  {
    id: 'vidsrc',
    name: 'VidSrc.sh',
    movie: (id) => `https://vidsrc.sh/embed/movie/${id}`,
    tv: (id, s, e) => `https://vidsrc.sh/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'vidlink',
    name: 'VidLink',
    movie: (id) => `https://vidlink.pro/movie/${id}?title=false&primaryColor=f2b36a&secondaryColor=12202f&iconColor=f4f7fb&icons=vid&nextbutton=true`,
    tv: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}?title=false&primaryColor=f2b36a&secondaryColor=12202f&iconColor=f4f7fb&icons=vid&nextbutton=true`,
  },
  {
    id: 'multiembed',
    name: 'MultiEmbed',
    movie: (id) => `https://multiembed.mov/?video_id=${id}&tmdb=1`,
    tv: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}`,
  },
  {
    id: 'embed-su',
    name: 'Embed.su',
    movie: (id) => `https://embed.su/embed/movie/${id}`,
    tv: (id, s, e) => `https://embed.su/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'vidsrc-cc',
    name: 'VidSrc.cc',
    movie: (id) => `https://vidsrc.cc/v2/embed/movie/${id}`,
    tv: (id, s, e) => `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}`,
  },
]

export const DEFAULT_AGGREGATOR = AGGREGATORS[0].id

export function getAggregator(id) {
  return AGGREGATORS.find((a) => a.id === id) || AGGREGATORS[0]
}

export function buildEmbedUrl(aggregator, { type, id, season, episode, dub }) {
  const base = type === 'tv'
    ? aggregator.tv(id, season, episode)
    : aggregator.movie(id)

  if (!dub) return base
  const joiner = base.includes('?') ? '&' : '?'
  return `${base}${joiner}dub=1`
}
