import { Inter } from 'next/font/google'
import './globals.css'
import './features.css'
import PwaRegister from '@/components/PwaRegister'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: { default: 'Insane Movies', template: '%s · Insane Movies' },
  description: 'Discover and stream trending movies and TV shows.',
  manifest: '/manifest.json',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
  appleWebApp: { capable: true, title: 'Insane Movies', statusBarStyle: 'black-translucent' },
}

export const viewport = {
  themeColor: '#0c121c',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://embed.vidrift.net" />
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="dns-prefetch" href="https://vidsrc.sh" />
        <link rel="dns-prefetch" href="https://vidlink.pro" />
        <link rel="dns-prefetch" href="https://multiembed.mov" />
        <link rel="dns-prefetch" href="https://embed.su" />
        <link rel="dns-prefetch" href="https://vidsrc.cc" />
      </head>
      <body className={`${inter.className} app-body`}>
        {children}
        <PwaRegister />
      </body>
    </html>
  )
}
