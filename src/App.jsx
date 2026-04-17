import "./App.css";
import "./index.css";
import "leaflet/dist/leaflet.css";
import UploadLocation from "./pages/UploadLocation";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import SplashScreen from "./pages/SplashScreen";
import UserSelection from "./pages/UserSelection";

import AdminLogin from "./pages/LoginPages/AdminLogin";
import OwnerLogin from "./pages/LoginPages/OwnerLogin";
import TenantLogin from "./pages/LoginPages/TenantLogin";

import AdminRegister from "./pages/RegisterPages/AdminRegister";
import OwnerRegister from "./pages/RegisterPages/OwnerRegister";
import TenantRegister from "./pages/RegisterPages/TenantRegister";
import SubscriptionPage from "./pages/RegisterPages/SubscriptionPage";

import AdminDashboard from "./pages/DashboardPages/AdminDashboard";
import OwnerDashboard from "./pages/DashboardPages/OwnerDashboard";
import TenantDashboard from "./pages/DashboardPages/TenantDashboard";

import OwnerProfilePage from "./components/Tenant'sDashboard/OwnerProfilePage";
import PaymentPage from "./pages/Payment/Payment";

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function DashboardSwitcher() {
  const navigate = useNavigate();
  useEffect(() => {
    const stored =
      localStorage.getItem("user") || sessionStorage.getItem("user");
    if (stored) {
      const { role } = JSON.parse(stored);
      if (role === "admin") navigate("/admin-dashboard");
      else if (role === "owner") navigate("/owner-dashboard");
      else if (role === "tenant") navigate("/tenant-dashboard");
      else navigate("/");
    } else {
      navigate("/");
    }
  }, [navigate]);
  return null;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SplashScreen />} />
        <Route path="/user-selection" element={<UserSelection />} />

        <Route path="/subscription" element={<SubscriptionPage />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/admin-register" element={<AdminRegister />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />

        {/* Owner Routes */}
        <Route path="/owner" element={<OwnerLogin />} />
        <Route path="/owner-login" element={<OwnerLogin />} />
        <Route path="/owner-register" element={<OwnerRegister />} />
        <Route path="/owner-dashboard" element={<OwnerDashboard />} />
        <Route path="/upload-location" element={<UploadLocation />} />

        {/* Tenant Routes */}
        <Route path="/tenant" element={<TenantLogin />} />
        <Route path="/tenant-login" element={<TenantLogin />} />
        <Route path="/tenant-register" element={<TenantRegister />} />
        <Route path="/tenant-dashboard" element={<TenantDashboard />} />

        {/* Owner Profile */}
        <Route path="/owner/:ownerId" element={<OwnerProfilePage />} />

        {/* NEW: Payment Page Routing */}
        <Route
          path="/payment/:tenantEmail/:ownerEmail"
          element={<PaymentPage />}
        />

        {/* Dashboard auto-redirect */}
        <Route path="/dashboard" element={<DashboardSwitcher />} />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
export default App;
