import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PwaProvider } from './context/PwaContext';
import { NetworkBanner } from './components/NetworkBanner';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SuperAdminPage from './pages/SuperAdminPage';
import HotelAdminPage from './pages/HotelAdminPage';
import WaiterPortalPage from './pages/WaiterPortalPage';
import KitchenDisplayPage from './pages/KitchenDisplayPage';
import CustomerMenuPage from './pages/CustomerMenuPage';

function ProtectedRoute({ children, allowedRoles, checkTenant = false }) {
  const { user, hotel, loading } = useAuth();
  const { slug } = useParams();

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-saffron-200 border-t-saffron-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={slug ? `/hotel/${slug}/login` : '/login'} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (checkTenant && user.role !== 'super_admin' && slug && hotel?.slug && hotel.slug !== slug.toLowerCase()) {
    return <Navigate to={`/hotel/${hotel.slug}/admin`} replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <PwaProvider>
        <BrowserRouter>
          <Toaster position="top-right" richColors closeButton />
          <NetworkBanner />
          <Routes>
          {/* Public SaaS Landing */}
          <Route path="/" element={<LandingPage />} />

          {/* Authentication */}
          <Route path="/login" element={<LoginPage mode="universal" />} />
          <Route path="/super-admin/login" element={<LoginPage mode="super_admin" />} />
          <Route path="/hotel/:slug/login" element={<LoginPage mode="hotel" />} />

          {/* Super Admin Portal */}
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <SuperAdminPage />
              </ProtectedRoute>
            }
          />

          {/* Hotel Admin / Manager Portal */}
          <Route
            path="/hotel/:slug/admin"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'hotel_admin', 'manager']} checkTenant>
                <HotelAdminPage />
              </ProtectedRoute>
            }
          />

          {/* Waiter Mobile-First Portal */}
          <Route
            path="/hotel/:slug/waiter"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'hotel_admin', 'manager', 'waiter']} checkTenant>
                <WaiterPortalPage />
              </ProtectedRoute>
            }
          />

          {/* Kitchen Display System (KDS) */}
          <Route
            path="/hotel/:slug/kds"
            element={
              <ProtectedRoute allowedRoles={['super_admin', 'hotel_admin', 'manager', 'kitchen', 'waiter']} checkTenant>
                <KitchenDisplayPage />
              </ProtectedRoute>
            }
          />

          {/* Public Branded Hotel Menu Preview */}
          <Route path="/hotel/:slug" element={<CustomerMenuPage previewOnly />} />

          {/* Customer QR Table Ordering Experience */}
          <Route path="/hotel/:slug/table/:qrToken" element={<CustomerMenuPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </PwaProvider>
    </AuthProvider>
  );
}
