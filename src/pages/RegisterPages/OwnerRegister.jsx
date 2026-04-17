// src/components/Owner/OwnerRegister.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase";
import {
  setDoc,
  doc,
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import {
  uploadImageToCloudinary,
  uploadMultipleImagesToCloudinary,
} from "../../utils/uploadToCloudinary";

// Dynamic QR
import { QRCodeCanvas } from "qrcode.react";

// Subscription plans (no free plan)
const subscriptionPlans = [
  { id: "monthly", name: "Monthly Plan", price: 99, period: "1 Month" },
  { id: "quarterly", name: "Quarterly Plan", price: 199, period: "3 Months" },
  {
    id: "halfYearly",
    name: "Half-Yearly Plan",
    price: 299,
    period: "6 Months",
  },
  { id: "yearly", name: "Yearly Plan", price: 499, period: "12 Months" },
];

// PG Finder UPI (fixed receiver)
const PGFINDER_UPI = "pawarparth233@okaxis";

const OwnerRegister = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    pgName: "",
    pgAddress: "",
    upiId: "", // OWNER's own UPI to receive rent
    totalRooms: "",
    rent: "",
    governmentIdType: "",
    governmentIdNumber: "",
    idPhotoFile: null,
    pgPhotos: [],
    password: "",
    confirmPassword: "",
    subscriptionPlan: "monthly", // default plan
    paymentScreenshot: null, // must be uploaded for all plans
  });

  const [idPhotoPreview, setIdPhotoPreview] = useState(null);
  const [pgPhotosPreviews, setPgPhotosPreviews] = useState([]);
  const [paymentScreenshotPreview, setPaymentScreenshotPreview] =
    useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [location, setLocation] = useState({ latitude: null, longitude: null });

  useEffect(() => {
    const sessionLoc = sessionStorage.getItem("registered_pg_location");
    if (sessionLoc) setLocation(JSON.parse(sessionLoc));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleIdPhotoChange = (e) => {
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

  const handlePgPhotosChange = (e) => {
    const files = Array.from(e.target.files);
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

    const validFiles = files.filter((file) => {
      if (!validTypes.includes(file.type)) {
        alert(`${file.name} is not a valid image format`);
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} exceeds 5MB limit`);
        return false;
      }
      return true;
    });

    const currentPhotosCount = formData.pgPhotos.length;
    const newPhotosCount = validFiles.length;
    if (currentPhotosCount + newPhotosCount > 10) {
      alert(
        `You can upload maximum 10 photos. Current: ${currentPhotosCount}, Trying to add: ${newPhotosCount}`
      );
      return;
    }

    const updatedPhotos = [...formData.pgPhotos, ...validFiles];
    setFormData({ ...formData, pgPhotos: updatedPhotos });

    const newPreviews = [];
    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push(reader.result);
        if (newPreviews.length === validFiles.length) {
          setPgPhotosPreviews([...pgPhotosPreviews, ...newPreviews]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePaymentScreenshotChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        alert("Please upload a valid image file (JPEG, PNG, or WebP)");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("Payment screenshot must be less than 5MB");
        return;
      }
      setFormData({ ...formData, paymentScreenshot: file });
      const reader = new FileReader();
      reader.onloadend = () => setPaymentScreenshotPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const removeIdPhoto = () => {
    setFormData({ ...formData, idPhotoFile: null });
    setIdPhotoPreview(null);
  };

  const removePgPhoto = (index) => {
    const updatedPhotos = formData.pgPhotos.filter((_, i) => i !== index);
    const updatedPreviews = pgPhotosPreviews.filter((_, i) => i !== index);
    setFormData({ ...formData, pgPhotos: updatedPhotos });
    setPgPhotosPreviews(updatedPreviews);
  };

  const removePaymentScreenshot = () => {
    setFormData({ ...formData, paymentScreenshot: null });
    setPaymentScreenshotPreview(null);
  };

  const selectedPlan = subscriptionPlans.find(
    (p) => p.id === formData.subscriptionPlan
  );

  const generateUpiQrValue = (amount) => {
    return `upi://pay?pa=${PGFINDER_UPI}&pn=PGFinder&am=${amount}&cu=INR`;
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
    if (formData.pgPhotos.length === 0) {
      setError("Please upload at least one PG photo");
      return;
    }
    if (!location.latitude || !location.longitude) {
      setError("Please upload PG location.");
      return;
    }
    if (!formData.rent) {
      setError("Please enter rent amount.");
      return;
    }
    if (!formData.upiId) {
      setError("Please enter your UPI ID.");
      return;
    }
    // Now: subscription is always paid; screenshot required
    if (!formData.paymentScreenshot) {
      setError("Please upload payment screenshot to continue.");
      return;
    }

    setLoading(true);
    try {
      const {
        idPhotoFile,
        pgPhotos,
        paymentScreenshot,
        confirmPassword,
        ...dataToSave
      } = formData;

      // Upload ID photo
      const idPhotoURL = await uploadImageToCloudinary(
        idPhotoFile,
        "owner",
        formData.email,
        "id-photo"
      );
      if (!idPhotoURL) {
        setError("Failed to upload ID photo");
        setLoading(false);
        return;
      }

      // Upload PG photos
      const pgPhotoURLs = await uploadMultipleImagesToCloudinary(
        pgPhotos,
        "owner",
        formData.email,
        "pg-photo"
      );
      if (!pgPhotoURLs.length) {
        setError("Failed to upload PG photos");
        setLoading(false);
        return;
      }

      // Upload payment screenshot (always required)
      const paymentScreenshotURL = await uploadImageToCloudinary(
        paymentScreenshot,
        "owner",
        formData.email,
        "payment-screenshot"
      );
      if (!paymentScreenshotURL) {
        setError("Failed to upload payment screenshot");
        setLoading(false);
        return;
      }

      const ownerData = {
        ...dataToSave,
        location,
        idPhotoURL,
        pgPhotoURLs,
        paymentScreenshotURL,
        subscriptionPlan: formData.subscriptionPlan,
        subscriptionPrice: selectedPlan?.price || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        role: "owner",
        status: "pending_verification",
        verified: false,
      };

      await setDoc(doc(db, "owners", formData.email), ownerData);

      await addDoc(collection(db, "adminRequests"), {
        userId: formData.email,
        ...ownerData,
        userType: "owner",
        createdAt: serverTimestamp(),
        verified: false,
      });

      sessionStorage.removeItem("registered_pg_location");
      alert("Registration successful! Pending admin verification.");
      navigate("/owner-login");
    } catch (error) {
      setError("Registration failed. Please try again.");
      console.error("Registration error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex w-20 h-20 bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl items-center justify-center shadow-lg mb-4">
            <svg
              className="w-10 h-10 text-white"
              viewBox="0 0 64 64"
              fill="none"
            >
              <path
                d="M32 8L12 22V48C12 50.2091 13.7909 52 16 52H28V36H36V52H48C50.2091 52 52 50.2091 52 48V22L32 8Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <h2 className="text-3xl font-bold text-gray-900">
            PG Owner Registration
          </h2>
          <p className="text-gray-600 mt-2">List your PG and start managing</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200 max-h-[75vh] overflow-y-auto">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Basic info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  placeholder="owner@example.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone
                </label>
                <input
                  name="phone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  placeholder="+91 1234567890"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Total Rooms
                </label>
                <input
                  name="totalRooms"
                  type="number"
                  required
                  value={formData.totalRooms}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  placeholder="Number of rooms"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rent Amount (₹ per month)
              </label>
              <input
                name="rent"
                type="number"
                required
                value={formData.rent}
                onChange={handleChange}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                placeholder="Monthly rent in INR"
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                PG Name
              </label>
              <input
                name="pgName"
                type="text"
                required
                value={formData.pgName}
                onChange={handleChange}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                placeholder="Your PG name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                PG Address
              </label>
              <textarea
                name="pgAddress"
                required
                value={formData.pgAddress}
                onChange={handleChange}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                rows="2"
                placeholder="Complete address"
              />
            </div>

            {/* Location */}
            <button
              type="button"
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 mb-4"
              onClick={() => navigate("/upload-location")}
            >
              Upload Location
            </button>
            <div className="text-xs text-gray-600 mb-3">
              {location.latitude && location.longitude
                ? `Location selected: (${location.latitude}, ${location.longitude})`
                : "No location selected yet."}
            </div>

            {/* Government ID */}
            <div className="border-t pt-5 mt-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Government ID Verification
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ID Type
                  </label>
                  <select
                    name="governmentIdType"
                    required
                    value={formData.governmentIdType}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  >
                    <option value="">Select ID Type</option>
                    <option value="aadhaar">Aadhaar Card</option>
                    <option value="pan">PAN Card</option>
                    <option value="driving_license">Driving License</option>
                    <option value="passport">Passport</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ID Number
                  </label>
                  <input
                    name="governmentIdNumber"
                    type="text"
                    required
                    value={formData.governmentIdNumber}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                    placeholder="Enter ID number"
                  />
                </div>
              </div>

              {/* Owner's own UPI to receive rent */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Your UPI ID for rent
                  <span className="ml-1 text-red-600">*</span>
                </label>
                <input
                  name="upiId"
                  type="text"
                  required
                  value={formData.upiId}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  placeholder="yourname@upi"
                />
              </div>

              {/* ID photo upload */}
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
                      onChange={handleIdPhotoChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="idPhoto"
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-teal-500 transition-colors bg-gray-50 hover:bg-gray-100"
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
                      className="w-full h-48 object-contain border-2 border-teal-500 rounded-lg bg-gray-50"
                    />
                    <button
                      type="button"
                      onClick={removeIdPhoto}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition-colors"
                    >
                      ✕
                    </button>
                    <p className="text-xs text-gray-600 mt-2 text-center">
                      {formData.idPhotoFile?.name}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* PG photos */}
            <div className="border-t pt-5 mt-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-2">
                PG Photos
              </h3>
              <p className="text-xs text-gray-500 mb-3">
                Upload photos of your PG (Max 10 photos, 5MB each)
              </p>
              <div className="mb-4">
                <input
                  type="file"
                  id="pgPhotos"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handlePgPhotosChange}
                  multiple
                  className="hidden"
                />
                <label
                  htmlFor="pgPhotos"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-teal-500 transition-colors bg-gray-50 hover:bg-gray-100"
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
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <span className="text-sm text-gray-600">
                    Click to upload PG photos
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    {formData.pgPhotos.length > 0
                      ? `${formData.pgPhotos.length}/10 photos uploaded`
                      : "PNG, JPG or WebP (Max 10 photos)"}
                  </span>
                </label>
              </div>
              {pgPhotosPreviews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {pgPhotosPreviews.map((preview, idx) => (
                    <div key={idx} className="relative group">
                      <img
                        src={preview}
                        alt={`PG Photo ${idx + 1}`}
                        className="w-full h-24 object-cover rounded-lg border-2 border-gray-200 group-hover:border-teal-500 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => removePgPhoto(idx)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        ✕
                      </button>
                      <p className="text-xs text-gray-600 mt-1 text-center truncate">
                        {formData.pgPhotos[idx]?.name}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Subscription + dynamic UPI QR */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subscription Plan
              </label>
              <select
                name="subscriptionPlan"
                value={formData.subscriptionPlan}
                onChange={handleChange}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
              >
                {subscriptionPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} - ₹{plan.price} / {plan.period}
                  </option>
                ))}
              </select>
            </div>

            <div className="border border-green-300 rounded-lg p-4 mb-5">
              <p className="font-semibold mb-2 text-green-800">
                Pay <span className="font-bold">₹{selectedPlan?.price}</span> to
                PG Finder UPI:{" "}
                <span className="ml-2 text-green-900">{PGFINDER_UPI}</span>
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <QRCodeCanvas
                  value={generateUpiQrValue(selectedPlan?.price || 0)}
                  size={160}
                />
                <div className="w-full">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Payment Screenshot
                  </label>
                  {!paymentScreenshotPreview ? (
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handlePaymentScreenshotChange}
                      className="block"
                    />
                  ) : (
                    <div className="relative mb-2">
                      <img
                        src={paymentScreenshotPreview}
                        alt="Payment Screenshot"
                        className="w-40 h-32 object-cover rounded border border-teal-500"
                      />
                      <button
                        type="button"
                        onClick={removePaymentScreenshot}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full px-2 py-0.5 hover:bg-red-700 text-xs"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    Scan QR with any UPI app, pay the subscription amount and
                    upload the screenshot. Admin will verify your payment.
                  </p>
                </div>
              </div>
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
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
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 outline-none"
                  placeholder="Confirm password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-teal-600 text-white py-3 rounded-lg font-medium hover:bg-teal-700 mt-6 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Registering..." : "Register as PG Owner"}
            </button>
          </form>

          <div className="text-center mt-6">
            <button
              onClick={() => navigate("/owner-login")}
              className="text-teal-600 hover:text-teal-700 font-medium text-sm"
            >
              Already have an account? Sign in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OwnerRegister;
