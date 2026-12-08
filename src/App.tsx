import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { CatalogProvider, CompareProvider, useCatalog } from './lib/catalog'
import { CompareTray, Footer, Header, Loading, NotFound } from './components/ui'
import Home from './pages/Home'

const Guide = lazy(() => import('./pages/Guide'))
const Learn = lazy(() => import('./pages/Learn'))
const CatalogPage = lazy(() => import('./pages/Catalog'))
const ProductPage = lazy(() => import('./pages/Product'))
const Compare = lazy(() => import('./pages/Compare'))
const Lab = lazy(() => import('./pages/Lab'))
const Glossary = lazy(() => import('./pages/Glossary'))
const About = lazy(() => import('./pages/About'))

function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => { if (!hash) window.scrollTo(0, 0) }, [pathname, hash])
  return null
}

function Gate({ children }: { children: React.ReactNode }) {
  const { catalog, error } = useCatalog()
  if (error) return <div className="wrap section"><p className="lede">{error}</p></div>
  if (!catalog) return <Loading />
  return <>{children}</>
}

export default function App() {
  return <CatalogProvider><CompareProvider>
    <ScrollTop />
    <Header />
    <main>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pilih" element={<Gate><Guide /></Gate>} />
          <Route path="/kenali" element={<Gate><Learn /></Gate>} />
          <Route path="/kenali/:key" element={<Gate><Learn /></Gate>} />
          <Route path="/katalog" element={<Gate><CatalogPage /></Gate>} />
          <Route path="/produk/:id" element={<Gate><ProductPage /></Gate>} />
          <Route path="/bandingkan" element={<Gate><Compare /></Gate>} />
          <Route path="/lab" element={<Lab />} />
          <Route path="/kamus" element={<Glossary />} />
          <Route path="/tentang-data" element={<Gate><About /></Gate>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </main>
    <Footer />
    <CompareTray />
  </CompareProvider></CatalogProvider>
}
