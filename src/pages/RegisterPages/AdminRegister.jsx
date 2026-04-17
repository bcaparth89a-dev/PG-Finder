import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addAdmin } from "../../auth";
// You can import a lucide icon for professional look:
import { ShieldCheck } from "lucide-react"; // install lucide-react for best icons

const AdminRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    adminCode: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Remove debug logs
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match!");
      return;
    }
    if (formData.adminCode !== "ADMIN2025") {
      setError("Invalid admin access code!");
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword, ...dataToSave } = formData;
      await addAdmin(dataToSave);
      alert("Registration successful!");
      navigate("/admin-login");
    } catch (error) {
      if (error.message === "Email already registered") {
        setError("This email is already registered. Please login.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          {/* Professional gray logo icon */}
          <div className="inline-flex w-20 h-20 bg-gradient-to-br from-gray-700 via-gray-500 to-gray-400 rounded-2xl items-center justify-center shadow-lg mb-4">
            <ShieldCheck className="w-10 h-10 text-gray-100" />{" "}
            {/* lucide icon, scales responsively */}
          </div>
          <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">
            Admin Registration
          </h2>
          <p className="text-gray-500 mt-2 text-base leading-relaxed">
            Create your admin account
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                name="fullName"
                type="text"
                required
                value={formData.fullName}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
                placeholder="admin@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                name="phone"
                type="tel"
                required
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
                placeholder="+91 1234567890"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Admin Access Code
              </label>
              <input
                name="adminCode"
                type="text"
                required
                value={formData.adminCode}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
                placeholder="Enter admin code"
              />
              <p className="text-xs text-gray-400 mt-1">
                Contact your system administrator for the access code
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
                placeholder="Create password"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirm Password
              </label>
              <input
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
                placeholder="Confirm password"
              />
            </div>
            {/* Professional button with gray gradient and animation */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-gray-700 via-gray-600 to-gray-500 text-white py-3 rounded-lg font-semibold hover:from-gray-800 hover:to-gray-700 transition-all shadow-md hover:shadow-xl mt-6 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-5 w-5 text-gray-100"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Creating Account...
                </span>
              ) : (
                "Create Admin Account"
              )}
            </button>
          </form>
          <div className="text-center mt-6">
            <button
              onClick={() => navigate("/admin-login")}
              className="text-gray-700 hover:text-gray-900 font-medium text-sm transition-colors"
            >
              Already have an account? Sign in
            </button>
          </div>
        </div>
        <div className="text-center mt-6">
          <button
            onClick={() => navigate("/user-selection")}
            className="text-gray-500 hover:text-gray-900 text-sm flex items-center justify-center gap-2 mx-auto transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to role selection
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminRegister;
