import { Suspense, lazy, useLayoutEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import { WhatsAppFloat } from './components/Bits';
import Home from './pages/Home';
import Services from './pages/Services';
import ServiceDetail from './pages/ServiceDetail';
import Team from './pages/Team';
import Book from './pages/Book';
import Concession from './pages/Concession';
import Fees from './pages/Fees';
import Online from './pages/Online';
import Resources from './pages/Resources';
import Article from './pages/Article';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';
import Account from './pages/Account';
import { useLive } from './lib/live';

// Staff panels: loaded only when opened, shown without the public header and footer.
const AdminPanel = lazy(() => import('./admin/AdminPanel'));
const DoctorPanel = lazy(() => import('./admin/DoctorPanel'));
const panelLoading = <div className="grid min-h-screen place-items-center bg-cream font-bold text-muted">Loading…</div>;

// The browser must not put the page back where it was (on reload or back/forward): we decide.
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

/** Every page opens at the very top, also when its own menu link is clicked again. */
function ScrollToTop() {
  const { pathname, key } = useLocation();
  useLayoutEffect(() => {
    // 'instant' overrides the site's smooth scrolling, so the jump cannot be cut short.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, key]);
  return null;
}

export default function App() {
  // Re-render everything when live clinic data arrives (phone, address and hours are copied onto clinic).
  useLive();
  const { pathname } = useLocation();
  if (/^\/secondhome(admin|doctor)(\/|$)/.test(pathname)) {
    return (
      <>
        <ScrollToTop />
        <Suspense fallback={panelLoading}>
          <Routes>
            <Route path="/secondhomeadmin/*" element={<AdminPanel />} />
            <Route path="/secondhomedoctor/*" element={<DoctorPanel />} />
          </Routes>
        </Suspense>
      </>
    );
  }
  return (
    <>
      <ScrollToTop />
      <a className="absolute -top-16 start-3 z-[100] rounded-xl bg-ink px-4 py-2.5 text-white focus:top-3" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/team" element={<Team />} />
          <Route path="/book" element={<Book />} />
          <Route path="/concession" element={<Concession />} />
          <Route path="/fees" element={<Fees />} />
          <Route path="/online" element={<Online />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/resources/:slug" element={<Article />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <WhatsAppFloat />
    </>
  );
}
