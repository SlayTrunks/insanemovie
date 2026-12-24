import Loading from '@/components/Loading'
import Navbar from '@/components/Navbar'

export default function LoadingRoute() {
  return (
    <div className="page-shell">
      <Navbar />
      <div className="content-wrap">
        <Loading />
      </div>
    </div>
  )
}
