import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { CatalogProvider, CompareProvider, useCatalog } from './lib/catalog'
import { CompareTray, Footer, Header, Loading, Motion, NotFound } from './components/ui'
import Home from './pages/Home'

// After a deploy, an open tab may ask for page files that no longer exist: reload once to pick up the new ones.
const page = <T,>(f: () => Promise<T>) => lazy(() => (f() as Promise<{ default: React.ComponentType }>).then(m => { sessionStorage.removeItem('rd-reloaded'); return m }, err => {
  if (!sessionStorage.getItem('rd-reloaded')) { sessionStorage.setItem('rd-reloaded', '1'); location.reload(); return new Promise<never>(() => {}) }
  throw err
}))
const Guide = page(() => import('./pages/Guide'))
const Learn = page(() => import('./pages/Learn'))
const CatalogPage = page(() => import('./pages/Catalog'))
const ProductPage = page(() => import('./pages/Product'))
const Compare = page(() => import('./pages/Compare'))
const Lab = page(() => import('./pages/Lab'))
const Glossary = page(() => import('./pages/Glossary'))
const About = page(() => import('./pages/About'))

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
    <Motion />
    <a className="skip-link" href="#main-content">Lewati ke konten</a>
    <Header />
    <main id="main-content">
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
