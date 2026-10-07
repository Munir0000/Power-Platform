import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { RequireSignIn } from './components/RequireSignIn';
import Home from './pages/Home';

// Signed-in pages load on demand so the public Home page stays light.
const MyCases = lazy(() => import('./pages/MyCases'));
const NewCase = lazy(() => import('./pages/NewCase'));
const CaseDetail = lazy(() => import('./pages/CaseDetail'));

const pageFallback = <div className="page" aria-busy="true" />;

export default function App() {
  return (
    <Layout>
      <Suspense fallback={pageFallback}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cases" element={<RequireSignIn><MyCases /></RequireSignIn>} />
          <Route path="/cases/new" element={<RequireSignIn><NewCase /></RequireSignIn>} />
          <Route path="/cases/:id" element={<RequireSignIn><CaseDetail /></RequireSignIn>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
