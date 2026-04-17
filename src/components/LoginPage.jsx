import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser } from "../auth"; // Your login auth function

const LoginPage = ({ userType, dashboardRoute, registerRoute }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getUserTypeLabel = () => {
    const labels = {
      admin: "Admin",
      owner: "PG Owner",
      tenant: "Tenant",
    };
    return labels[userType] || "User";
  };

  const getUserTypeColor = () => {
    const colors = {
      admin: "from-gray-700 to-gray-900", // professional gray theme
      owner: "from-gray-600 to-gray-800",
      tenant: "from-gray-500 to-gray-700",
    };
    return colors[userType] || "from-gray-600 to-gray-800";
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await loginUser(
        formData.email,
        formData.password,
        userType
      );

      if (result.success) {
        const user = result.user;
        if ((userType === "owner" || userType === "tenant") && !user.verified) {
          setError(
            "Your account is pending verification by admin. Please wait for approval."
          );
          setLoading(false);
          return;
        }
        const fullUserObj = { ...user, role: userType };
        localStorage.removeItem("user");
        sessionStorage.removeItem("user");
        if (rememberMe) {
          localStorage.setItem("user", JSON.stringify(fullUserObj));
        } else {
          sessionStorage.setItem("user", JSON.stringify(fullUserObj));
        }
        if (fullUserObj.role === "admin") {
          navigate("/admin-dashboard");
        } else if (fullUserObj.role === "owner") {
          navigate("/owner-dashboard");
        } else if (fullUserObj.role === "tenant") {
          navigate("/tenant-dashboard");
        } else {
          navigate("/");
        }
      } else {
        setError("Invalid email or password");
      }
    } catch (error) {
      setError(error.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center py-6 sm:py-8 md:py-12 px-4 relative overflow-hidden">
      {/* No background image/overlays */}
      <div className="w-full max-w-sm sm:max-w-md relative z-10">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-2 leading-tight">
            {getUserTypeLabel()} Login
          </h2>
          <p className="text-xs sm:text-sm md:text-base text-gray-600 leading-relaxed">
            Welcome back! Please enter your details
          </p>
        </div>
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-gray-200 p-6 sm:p-8 md:p-10 backdrop-blur-lg">
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm animate-pulse">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                  {/* Email icon */}
                  <svg
                    className="w-5 h-5 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4h16v16H4V4zm16 0l-8 8-8-8"
                    />
                  </svg>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-200 rounded-xl
                    focus:ring-2 focus:ring-gray-500 focus:border-gray-500 outline-none transition-all
                    text-gray-900 placeholder-gray-400 hover:border-gray-300"
                  placeholder="your@example.com"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                  {/* Password icon */}
                  <svg
                    className="w-5 h-5 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 11c1.654 0 3-1.346 3-3s-1.346-3-3-3-3 1.346-3 3 1.346 3 3 3zM17 11V7c0-2.757-2.243-5-5-5S7 4.243 7 7v4"
                    />
                  </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-12 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-200 rounded-xl
                    focus:ring-2 focus:ring-gray-500 focus:border-gray-500 outline-none transition-all
                    text-gray-900 placeholder-gray-400 hover:border-gray-300"
                  placeholder="Enter your password"
                />
                {/* show/hide button */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                >
                  {showPassword ? (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.94 17.94A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7A9.969 9.969 0 013 7.05m.06 0A9.969 9.969 0 0122 12c-1.274 4.057-5.064 7-9.542 7C7.477 19 3.688 16.056 2.415 12"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4.354v15.292M16.94 14.94A8.963 8.963 0 0012 15c-4.478 0-8.268-2.943-9.542-7A9.969 9.969 0 013 7.05m.06 0A9.969 9.969 0 0122 12c-1.274 4.057-5.064 7-9.542 7C7.477 19 3.688 16.056 2.415 12"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs sm:text-sm mb-3">
              <label className="flex items-center cursor-pointer group">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-gray-600 border-gray-300 rounded focus:ring-2 focus:ring-gray-500 cursor-pointer"
                />
                <span className="ml-2 text-gray-600 group-hover:text-gray-900 transition-colors">
                  Remember me
                </span>
              </label>
              <a
                href="#"
                className="text-gray-500 hover:text-gray-700 font-semibold transition-colors"
              >
                Forgot password?
              </a>
            </div>
            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-gradient-to-r ${getUserTypeColor()} text-white py-2.5 sm:py-3 text-sm sm:text-base rounded-xl font-semibold hover:shadow-lg hover:scale-[1.02] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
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
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm-2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Signing In...
                </span>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
          <div className="relative my-5 sm:my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-xs sm:text-sm">
              <span className="px-3 bg-white text-gray-500 font-medium">
                Don't have an account?
              </span>
            </div>
          </div>
          <button
            onClick={() => navigate(registerRoute)}
            className="w-full border-2 border-gray-400 text-gray-700 hover:bg-gray-100 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl font-semibold transition-all duration-200"
          >
            Create a new account
          </button>
        </div>
        <div className="text-center mt-4 sm:mt-6">
          <button
            onClick={() => navigate("/user-selection")}
            className="text-xs sm:text-sm text-gray-500 hover:text-gray-900 flex items-center justify-center gap-2 mx-auto transition-colors font-medium"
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

export default LoginPage;
