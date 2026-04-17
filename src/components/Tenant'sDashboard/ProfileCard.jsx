import React, { useState } from "react";

const readableDate = (value) => {
  if (!value) return "N/A";
  if (typeof value === "object" && value.seconds)
    return new Date(value.seconds * 1000).toLocaleString();
  return String(value);
};

const maskPassword = (pwd) => {
  if (!pwd) return "";
  return "•".repeat(8);
};

const ProfileCard = ({ user }) => {
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-10 px-4 sm:px-6 lg:px-8">
      {/* Fullscreen photo modal */}
      {showPhotoModal && user.idPhotoURL && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <button
            className="absolute top-6 left-6 px-4 py-2 bg-white text-gray-900 rounded-lg shadow text-sm font-medium"
            onClick={() => setShowPhotoModal(false)}
          >
            ← Back
          </button>
          <img
            src={user.idPhotoURL}
            alt="ID proof"
            className="max-h-[85vh] max-w-full rounded-xl shadow-2xl object-contain"
          />
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-8">
        {/* HEADER – same pattern as owner/admin, but for tenant */}
        <div className="w-full bg-white dark:bg-gray-900 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 p-8">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <button
              type="button"
              onClick={() => {
                if (user.idPhotoURL) setShowPhotoModal(true);
              }}
              title={user.idPhotoURL ? "Click to enlarge" : undefined}
              className="flex-shrink-0 w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gray-900 text-white flex items-center justify-center text-2xl sm:text-3xl font-semibold overflow-hidden shadow"
            >
              {user.idPhotoURL ? (
                <img
                  src={user.idPhotoURL}
                  alt="Tenant"
                  className="w-full h-full object-cover"
                />
              ) : (
                (user.fullName || user.email || "T").charAt(0).toUpperCase()
              )}
            </button>

            {/* Text block */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white mb-1">
                {user.fullName || "Tenant name"}
              </h1>

              <p className="text-sm sm:text-base text-gray-500 truncate">
                {user.email || "Email not set"}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border bg-gray-50 text-gray-700 border-gray-200">
                  Tenant account
                </span>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                    user.verified
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {user.verified ? "Verified" : "Pending verification"}
                </span>
              </div>

              {user.preferredLocation && (
                <p className="mt-3 text-xs sm:text-sm text-gray-500">
                  Looking near:{" "}
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {user.preferredLocation}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* MAIN CARD – details layout similar to admin card */}
        <div className="w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 md:py-9">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 md:gap-x-8 gap-y-4">
            {/* Preferred location */}
            <div className="flex flex-col">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Preferred location
              </label>
              <div className="text-base sm:text-lg text-gray-800 font-medium">
                {user.preferredLocation || "Not specified"}
              </div>
            </div>

            {/* Role */}
            <div className="flex flex-col">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Role
              </label>
              <div className="text-base sm:text-lg text-gray-800 font-medium">
                {user.role || "Tenant"}
              </div>
            </div>

            {/* Occupation */}
            <div className="flex flex-col">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Occupation
              </label>
              <div className="text-base sm:text-lg text-gray-800 font-medium">
                {user.occupation || "Not specified"}
              </div>
            </div>

            {/* Budget range */}
            <div className="flex flex-col">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Budget range
              </label>
              <div className="text-base sm:text-lg text-gray-800 font-medium">
                {user.budgetRange || "Not specified"}
              </div>
            </div>

            {/* Government ID type */}
            <div className="flex flex-col">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Government ID type
              </label>
              <div className="text-base sm:text-lg text-gray-800 font-medium">
                {user.governmentIdType || "Not provided"}
              </div>
            </div>

            {/* Government ID number */}
            <div className="flex flex-col">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Government ID number
              </label>
              <div className="text-base sm:text-lg text-gray-800 font-mono">
                {user.governmentIdNumber || "Not provided"}
              </div>
            </div>

            {/* Password (masked, read-only) */}
            <div className="flex flex-col md:col-span-2">
              <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                Password
              </label>
              <input
                type="password"
                disabled
                value={maskPassword(user.password)}
                className="w-full border-b border-gray-300 bg-transparent px-0 pb-1 text-base sm:text-lg text-gray-900 tracking-[0.35em] cursor-default"
                autoComplete="new-password"
              />
            </div>
          </div>

          {/* Footer: created / updated */}
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-500">
            <div>
              <div className="font-semibold text-gray-600 dark:text-gray-300">
                Created at
              </div>
              <div className="mt-0.5 text-gray-600 dark:text-gray-400">
                {readableDate(user.createdAt)}
              </div>
            </div>
            <div>
              <div className="font-semibold text-gray-600 dark:text-gray-300">
                Updated at
              </div>
              <div className="mt-0.5 text-gray-600 dark:text-gray-400">
                {readableDate(user.updatedAt)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;
