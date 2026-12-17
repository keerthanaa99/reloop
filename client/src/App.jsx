import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import ErrorBoundary from './components/ui/ErrorBoundary.jsx';
import Spinner from './components/ui/Spinner.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import EditReturnPage from './pages/EditReturnPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import RegisterReturnPage from './pages/RegisterReturnPage.jsx';
import ReturnDetailPage from './pages/ReturnDetailPage.jsx';
import ReturnsListPage from './pages/ReturnsListPage.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx'));

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<Spinner label="Loading page..." />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/returns" element={<ReturnsListPage />} />
                  <Route path="/returns/new" element={<RegisterReturnPage />} />
                  <Route path="/returns/:id" element={<ReturnDetailPage />} />
                  <Route path="/returns/:id/edit" element={<EditReturnPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
