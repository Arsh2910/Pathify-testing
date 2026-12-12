import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Landing from './pages/Landing';
import Navbar from './components/Navbar';
import CommandPalette from './components/CommandPalette';
import ToastContainer from './components/ToastContainer';
import ErrorBoundary from './components/ErrorBoundary';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import SharedRoadmap from './pages/SharedRoadmap';
import IntakeForm from './pages/IntakeForm';
import LoadingScreen from './pages/LoadingScreen';
import RoadmapDetail from './pages/RoadmapDetail';
import NotFoundPage from './pages/NotFoundPage';
import useAuthStore from './store/authStore';

function PageStart() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0,0); }, [pathname]);
  return null;
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const { token, checkAuth, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (token) {
      checkAuth();
    }
  }, [token, checkAuth]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <PageStart />
        <ToastContainer />
        <Routes>
          <Route path="/meadow" element={<Landing />} />
          {!isAuthenticated && <Route path="/" element={<Landing />} />}
          <Route element={<><Navbar />{isAuthenticated && <CommandPalette />}<Outlet /></>}>
          <Route path="/shared/:token" element={<SharedRoadmap />} />
          {/* Public Auth */}
          <Route path="/login" element={<AuthPage initialTab="login" />} />
          <Route path="/register" element={<AuthPage initialTab="register" />} />
          <Route path="/forgot-password" element={<AuthPage initialTab="forgot" />} />
          <Route path="/reset-password" element={<AuthPage initialTab="reset" />} />

          {/* Protected Application Routes */}
          {isAuthenticated && <Route path="/" element={<Dashboard />} />}
          <Route
            path="/new"
            element={
              <ProtectedRoute>
                <IntakeForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roadmaps/:id/loading"
            element={
              <ProtectedRoute>
                <LoadingScreen />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roadmaps/:id"
            element={
              <ProtectedRoute>
                <RoadmapDetail />
              </ProtectedRoute>
            }
          />

          {/* 404 Dedicated Route */}
          <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
