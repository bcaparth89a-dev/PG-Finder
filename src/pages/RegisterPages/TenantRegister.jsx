import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addTenant } from "../../auth";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase";

const TenantRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    occupation: "",
    preferredLocation: "",
    budgetRange: "",
    governmentIdType: "",
    governmentIdNumber: "",
    idPhotoFile: null,
    password: "",
    confirmPassword: "",
  });
  const [idPhotoPreview, setIdPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        alert("Please upload a valid image file (JPEG, PNG, or WebP)");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("File size must be less than 5MB");
        return;
      }
      setFormData({ ...formData, idPhotoFile: file });
      const reader = new FileReader();
      reader.onloadend = () => setIdPhotoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setFormData({ ...formData, idPhotoFile: null });
    setIdPhotoPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match!");
      return;
    }
    if (!formData.idPhotoFile) {
      setError("Please upload your ID photo");
      return;
    }
    setLoading(true);
    try {
      const { idPhotoFile, confirmPassword, ...dataToSave } = formData;
      const docId = await addTenant(dataToSave, idPhotoFile);
      await addDoc(collection(db, "adminRequests"), {
        userType: "tenant",
        userId: docId,
        email: formData.email,
        fullName: formData.fullName,
        createdAt: serverTimestamp(),
        verified: false,
      });
      alert("Registration successful! Your account is pending verification.");
      navigate("/tenant-login");
    } catch (error) {
      console.error("Registration error:", error);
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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-20 h-20 bg-gradient-to-br from-gray-700 to-gray-500 rounded-2xl items-center justify-center shadow-lg mb-4">
            <svg
              className="w-10 h-10 text-gray-100"
              viewBox="0 0 64 64"
              fill="none"
            >
              <path
                d="M32 8L12 22V48C12 50.2091 13.7909 52 16 52H28V36H36V52H48C50.2091 52 52 50.2091 52 48V22L32 8Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">
            Tenant Registration
          </h2>
          <p className="text-gray-500 mt-2 text-base leading-relaxed">
            Find your perfect PG stay
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200 max-h-[70vh] overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Your name"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="tenant@example.com"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 1234567890"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
              />
            </div>

            <div>
              <label
                htmlFor="occupation"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Occupation
              </label>
              <select
                id="occupation"
                name="occupation"
                required
                value={formData.occupation}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 outline-none transition-all text-gray-800"
              >
                <option value="">Select occupation</option>
                <option value="student">Student</option>
                <option value="working">Working Professional</option>
                <option value="business">Business</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="preferredLocation"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Preferred Location
              </label>
              <input
                id="preferredLocation"
                name="preferredLocation"
                type="text"
                required
                value={formData.preferredLocation}
                onChange={handleChange}
                placeholder="City or area"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 focus:border-gray-500 outline-none transition-all text-gray-800"
              />
            </div>

            <div>
              <label
                htmlFor="budgetRange"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Budget Range (Monthly)
              </label>
              <select
                id="budgetRange"
                name="budgetRange"
                required
                value={formData.budgetRange}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 outline-none transition-all text-gray-800"
              >
                <option value="">Select budget</option>
                <option value="5000-8000">₹5,000 - ₹8,000</option>
                <option value="8000-12000">₹8,000 - ₹12,000</option>
                <option value="12000-20000">₹12,000 - ₹20,000</option>
                <option value="20000+">₹20,000+</option>
              </select>
            </div>

            <div className="border-t pt-5 mt-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Government ID Verification
              </h3>
              <div className="mb-4">
                <label
                  htmlFor="governmentIdType"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  ID Type
                </label>
                <select
                  id="governmentIdType"
                  name="governmentIdType"
                  required
                  value={formData.governmentIdType}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 outline-none transition-all text-gray-800"
                >
                  <option value="">Select ID Type</option>
                  <option value="aadhaar">Aadhaar Card</option>
                  <option value="pan">PAN Card</option>
                  <option value="driving_license">Driving License</option>
                  <option value="passport">Passport</option>
                  <option value="voter_id">Voter ID</option>
                </select>
              </div>

              <div className="mb-4">
                <label
                  htmlFor="governmentIdNumber"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  ID Number
                </label>
                <input
                  id="governmentIdNumber"
                  name="governmentIdNumber"
                  type="text"
                  required
                  value={formData.governmentIdNumber}
                  onChange={handleChange}
                  placeholder="Enter ID number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 outline-none transition-all text-gray-800"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload ID Photo
                </label>

                {!idPhotoPreview ? (
                  <div className="relative">
                    <input
                      type="file"
                      id="idPhoto"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="idPhoto"
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-gray-500 transition-colors bg-gray-50 hover:bg-gray-100"
                    >
                      <svg
                        className="w-10 h-10 text-gray-400 mb-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                        />
                      </svg>
                      <span className="text-sm text-gray-600">
                        Click to upload ID photo
                      </span>
                      <span className="text-xs text-gray-500 mt-1">
                        PNG, JPG or WebP (Max 5MB)
                      </span>
                    </label>
                  </div>
                ) : (
                  <div className="relative">
                    <img
                      src={idPhotoPreview}
                      alt="ID Preview"
                      className="w-full h-48 object-contain border-2 border-gray-500 rounded-lg bg-gray-50"
                    />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition-colors"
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
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                    <p className="text-xs text-gray-600 mt-2 text-center">
                      {formData.idPhotoFile?.name}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Create password"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 outline-none transition-all text-gray-800"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-400 outline-none transition-all text-gray-800"
              />
            </div>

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
                  Registering...
                </span>
              ) : (
                "Register as Tenant"
              )}
            </button>
          </form>
          <div className="text-center mt-6">
            <button
              onClick={() => navigate("/tenant-login")}
              className="text-gray-700 hover:text-gray-900 font-medium text-sm transition-colors"
            >
              Already have an account? Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TenantRegister;
