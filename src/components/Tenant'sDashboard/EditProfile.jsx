import React, { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";

const readableDate = (value) => {
  if (!value) return "N/A";
  if (typeof value === "object" && value.seconds)
    return new Date(value.seconds * 1000).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  return String(value);
};

const EditProfile = ({ user, onProfileUpdate }) => {
  const [fullName, setFullName] = useState(user.fullName || "");
  const [preferredLocation, setPreferredLocation] = useState(
    user.preferredLocation || ""
  );
  const [role, setRole] = useState(user.role || "");
  const [occupation, setOccupation] = useState(user.occupation || "");
  const [budgetRange, setBudgetRange] = useState(user.budgetRange || "");
  const [governmentIdType, setGovernmentIdType] = useState(
    user.governmentIdType || ""
  );
  const [governmentIdNumber, setGovernmentIdNumber] = useState(
    user.governmentIdNumber || ""
  );
  const [idPhotoURL, setIdPhotoURL] = useState(user.idPhotoURL || "");
  const [photoFile, setPhotoFile] = useState(null);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    if (!fullName.trim()) newErrors.fullName = "Full name is required";
    if (!preferredLocation.trim())
      newErrors.preferredLocation = "Preferred location is required";
    if (!governmentIdNumber.trim())
      newErrors.governmentIdNumber = "ID number is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file && file.size < 5 * 1024 * 1024 && file.type.startsWith("image/")) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setIdPhotoURL(reader.result);
      reader.readAsDataURL(file);
    } else {
      alert("Please select a valid image file under 5MB");
    }
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    let photoURL = user.idPhotoURL;
    if (photoFile) photoURL = idPhotoURL;

    const updatedData = {
      fullName: fullName.trim(),
      preferredLocation: preferredLocation.trim(),
      role: role.trim(),
      occupation: occupation.trim(),
      budgetRange: budgetRange.trim(),
      governmentIdType: governmentIdType.trim(),
      governmentIdNumber: governmentIdNumber.trim(),
      idPhotoURL: photoURL,
      password: password.trim() || user.password,
      updatedAt: new Date(),
    };

    try {
      await updateDoc(doc(db, "tenants", user.id), updatedData);
      const updatedUser = { ...user, ...updatedData };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
      if (onProfileUpdate) onProfileUpdate(updatedUser);

      // Professional success feedback
      const successBtn = document.querySelector("button[data-saving]");
      if (successBtn) successBtn.classList.add("success");
    } catch (err) {
      console.error("Profile update error:", err);
      alert("Failed to update profile. Please try again.");
    }
    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
              <svg
                className="w-5 h-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                Profile Settings
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-1">
                Update your tenant profile information
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Photo Section */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-slate-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                Profile Photo
              </h3>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="flex-shrink-0">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl border-4 border-slate-100 overflow-hidden shadow-lg bg-slate-50 flex items-center justify-center">
                    {idPhotoURL ? (
                      <img
                        src={idPhotoURL}
                        alt="Profile Photo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-3xl font-bold text-slate-400">
                        {(fullName || user.email || "U")
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <label className="inline-flex items-center px-4 py-3 border border-dashed border-slate-300 rounded-xl bg-slate-50 hover:border-slate-400 hover:bg-slate-50/80 transition-colors cursor-pointer text-sm font-medium text-slate-700 w-full sm:w-auto">
                    <svg
                      className="w-5 h-5 mr-2 text-slate-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                    {idPhotoURL ? "Change Photo" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-slate-500 mt-2">
                    Max 5MB. JPG, PNG, or WebP formats
                  </p>
                </div>
              </div>
            </div>

            {/* Main Form Fields */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    key: "fullName",
                    label: "Full Name *",
                    placeholder: "Enter your full name",
                    icon: "user",
                  },
                  {
                    key: "preferredLocation",
                    label: "Preferred Location *",
                    placeholder: "City, Area, Landmark",
                    icon: "map-pin",
                  },
                  {
                    key: "occupation",
                    label: "Occupation",
                    placeholder: "Company / Organization",
                    icon: "briefcase",
                  },
                  {
                    key: "role",
                    label: "Role / Position",
                    placeholder: "Job title or student status",
                    icon: "user-circle",
                  },
                ].map(({ key, label, placeholder, icon }) => (
                  <div key={key} className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                      <svg
                        className="w-4 h-4 text-slate-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        {icon === "user" && (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        )}
                        {icon === "map-pin" && (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                        )}
                        {icon === "briefcase" && (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        )}
                        {icon === "user-circle" && (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 20h5a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h12zM7 11a4 4 0 01-4-4 4 4 0 018-4 4 4 0 01-4 4z"
                          />
                        )}
                      </svg>
                      {label}
                    </label>
                    <input
                      type="text"
                      value={eval(key)}
                      onChange={(e) => {
                        const value = e.target.value;
                        setErrors({ ...errors, [key]: "" });
                        switch (key) {
                          case "fullName":
                            setFullName(value);
                            break;
                          case "preferredLocation":
                            setPreferredLocation(value);
                            break;
                          case "role":
                            setRole(value);
                            break;
                          case "occupation":
                            setOccupation(value);
                            break;
                        }
                      }}
                      className={`w-full px-4 py-3 border border-slate-200 rounded-xl text-base font-medium bg-slate-50 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 shadow-sm hover:shadow-md ${
                        errors[key]
                          ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-red-200"
                          : ""
                      }`}
                      placeholder={placeholder}
                    />
                    {errors[key] && (
                      <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                        <svg
                          className="w-4 h-4"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {errors[key]}
                      </p>
                    )}
                  </div>
                ))}

                {/* Budget Range */}
                <div className="md:col-span-2 space-y-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-slate-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    Monthly Budget Range
                  </label>
                  <input
                    type="text"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-base font-medium bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 shadow-sm hover:shadow-md"
                    placeholder="₹8,000 - ₹15,000 per month"
                  />
                </div>

                {/* Government ID */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-slate-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9a6.002 6.002 0 00-4-5.659V5a2 2 0 114 0v.341z"
                      />
                    </svg>
                    ID Type
                  </label>
                  <input
                    type="text"
                    value={governmentIdType}
                    onChange={(e) => setGovernmentIdType(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-base font-medium bg-slate-50 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all duration-200 shadow-sm hover:shadow-md"
                    placeholder="Aadhaar, PAN, Passport, etc."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Government ID Number
                  </label>
                  <input
                    type="text"
                    value={governmentIdNumber}
                    onChange={(e) => {
                      setErrors({ ...errors, governmentIdNumber: "" });
                      setGovernmentIdNumber(e.target.value);
                    }}
                    className={`w-full px-4 py-3 border ${
                      errors.governmentIdNumber
                        ? "border-red-300 bg-red-50 focus:border-red-500 focus:ring-red-500"
                        : "border-slate-200 bg-slate-50 focus:border-indigo-500 focus:ring-indigo-500"
                    } rounded-xl text-base font-medium focus:ring-2 transition-all duration-200 shadow-sm hover:shadow-md`}
                    placeholder="Enter your Aadhaar/PAN number"
                  />
                  {errors.governmentIdNumber && (
                    <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {errors.governmentIdNumber}
                    </p>
                  )}
                </div>
              </div>

              {/* Password Field */}
              <div className="mt-8 pt-8 border-t border-slate-200">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-slate-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                    New Password (Optional)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-base font-medium bg-slate-50 focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all duration-200 shadow-sm hover:shadow-md"
                    placeholder="Leave blank to keep current password"
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Account Status */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                Account Status
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Email
                  </span>
                  <span className="text-sm font-mono text-slate-900 bg-slate-100 px-3 py-1 rounded-lg">
                    {user.email}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Account Type
                  </span>
                  <span className="inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Tenant
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Verification
                  </span>
                  <span
                    className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                      user.verified
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : "bg-amber-100 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {user.verified ? "Verified" : "Pending"}
                  </span>
                </div>
              </div>
            </div>

            {/* Timestamps */}
            <div className="bg-gradient-to-r from-slate-50 to-slate-100 rounded-2xl border border-slate-200 p-6">
              <h4 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
                Account Timeline
              </h4>
              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">
                    Created
                  </div>
                  <div className="font-mono text-slate-900 font-semibold">
                    {readableDate(user.createdAt)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-1">
                    Last Updated
                  </div>
                  <div className="font-mono text-slate-900 font-semibold">
                    {readableDate(user.updatedAt)}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Button */}
            <div>
              <button
                data-saving
                onClick={handleSave}
                disabled={saving}
                className={`w-full group relative overflow-hidden rounded-2xl py-4 px-6 font-semibold text-base transition-all duration-200 flex items-center justify-center gap-2 shadow-lg ${
                  saving
                    ? "bg-slate-400 cursor-not-allowed shadow-none"
                    : "bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 active:scale-[0.98] shadow-indigo-500/25 hover:shadow-indigo-500/40 text-white border-0"
                }`}
              >
                {saving ? (
                  <>
                    <svg
                      className="w-5 h-5 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg
                      className="w-5 h-5 group-hover:scale-110 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
