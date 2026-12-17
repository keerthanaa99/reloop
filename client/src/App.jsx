import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import EditReturnPage from './pages/EditReturnPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterReturnPage from './pages/RegisterReturnPage.jsx';
import ReturnDetailPage from './pages/ReturnDetailPage.jsx';
import ReturnsListPage from './pages/ReturnsListPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
