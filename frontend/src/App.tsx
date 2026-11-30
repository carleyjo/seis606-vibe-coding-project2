import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SiteNavigation from './components/auth/SiteNavigation';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TravelBuddyPage from './pages/TravelBuddyPage';
import UserProfilePage from './pages/UserProfilePage';
import './App.css';

function AppLayout() {
  const { initializationError } = useAuth();

  return (
    <>
      <SiteNavigation />
      {initializationError && (
        <p className="auth-storage-warning" role="alert">
          {initializationError}
        </p>
      )}
      <Routes>
        <Route path="/" element={<TravelBuddyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <UserProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
