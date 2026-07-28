import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { clearLegacyOrderStorage } from './lib/ordersLocal';
import AuthLayout from './layouts/AuthLayout';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminLogin from './pages/auth/AdminLogin';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import MainLayout from './layouts/MainLayout';
import DriverLayout from './layouts/DriverLayout';
import AdminLayout from './layouts/AdminLayout';
import Home from './pages/Home';
import ProductDetails from './pages/ProductDetails';
import CartPage from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import OrderHistory from './pages/OrderHistory';
import OrderTracking from './pages/OrderTracking';
import AvailableOrders from './pages/driver/AvailableOrders';
import UpdateStatus from './pages/driver/UpdateStatus';
import DriverHistory from './pages/driver/DriverHistory';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminProducts from './pages/admin/AdminProducts';
import AdminOrders from './pages/admin/AdminOrders';
import AdminIssues from './pages/admin/AdminIssues';
import AdminPlaces from './pages/admin/AdminPlaces';
import { ProductsProvider } from './context/ProductsContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import RequireRole from './components/RequireRole';
import ScrollToTop from './components/ScrollToTop';
import './App.css';

function App() {
  useEffect(() => {
    const KEY = 'delivery_order_history_reset_v2';
    if (!localStorage.getItem(KEY)) {
      clearLegacyOrderStorage();
      localStorage.setItem(KEY, '1');
    }
  }, []);

  return (
    <AuthProvider>
      <CartProvider>
        <ProductsProvider>
          <ScrollToTop />
          <Routes>
            {/* Products */}
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/products/:id" element={<ProductDetails />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/order-confirmation/:id" element={<OrderConfirmation />} />
              <Route path="/orders" element={<OrderHistory />} />
              <Route path="/orders/:orderId" element={<OrderTracking />} />
            </Route>
            
            {/* Auth Routes */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/admin/login" element={<AdminLogin />} />
            </Route>

            {/* Driver Routes */}
            <Route
              element={
                <RequireRole role="driver" loginPath="/login" fallbackPath="/">
                  <DriverLayout />
                </RequireRole>
              }
            >
              <Route path="/driver" element={<AvailableOrders />} />
              <Route path="/driver/orders/:id" element={<UpdateStatus />} />
              <Route path="/driver/history" element={<DriverHistory />} />
            </Route>

            {/* Admin Routes */}
            <Route
              element={
                <RequireRole role="admin" loginPath="/admin/login" fallbackPath="/">
                  <AdminLayout />
                </RequireRole>
              }
            >
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/places" element={<AdminPlaces />} />
              <Route path="/admin/products" element={<AdminProducts />} />
              <Route path="/admin/orders" element={<AdminOrders />} />
              <Route path="/admin/issues" element={<AdminIssues />} />
            </Route>
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ProductsProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
