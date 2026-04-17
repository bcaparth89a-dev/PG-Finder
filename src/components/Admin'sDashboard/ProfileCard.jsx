import React, { useState } from "react";

// Utility function for readable dates
const readableDate = (value) => {
  if (!value) return "N/A";
  if (typeof value === "object" && value.seconds) {
    return new Date(value.seconds * 1000).toLocaleString();
  }
  return String(value);
};

// Reusable Tailwind classes
const labelClass =
  "text-xs sm:text-sm md:text-base text-gray-500 font-semibold mb-1";
const valueClass =
  "text-base sm:text-lg md:text-xl text-gray-700 font-medium mb-3";
const inputClass =
  "w-full border-b border-gray-300 px-2 py-1 bg-transparent focus:outline-none focus:border-gray-700 text-base sm:text-lg md:text-xl text-gray-900 transition-all";
const fieldBlock = "flex flex-col mb-3 sm:mb-4";

const ProfileCard = ({ user, updateLocalUser, isEditable }) => {
  const [edit, setEdit] = useState(false);
  const [profile, setProfile] = useState(user);
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleEmailChange = (e) => {
    setProfile({ ...profile, email: e.target.value });
  };

  const handleSave = () => {
    if (profile.password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }
    updateLocalUser(profile);
    setEdit(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* HEADER – visually similar to Owner header */}
        <div className="w-full bg-white dark:bg-gray-900 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 p-8">
          <div className="flex items-start gap-6">
            {/* Avatar (initial circle like you had) */}
            <div className="flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gray-900 flex items-center justify-center text-2xl sm:text-3xl font-extrabold text-white shadow-lg">
                {profile?.fullName?.charAt(0)?.toUpperCase() ?? "A"}
              </div>
            </div>

            {/* Text section */}
            <div className="flex-1 min-w-0">
              {edit ? (
                <input
                  className="w-full text-2xl sm:text-3xl font-bold pb-2 border-b border-gray-300 bg-transparent focus:outline-none focus:border-gray-700 text-gray-900 transition-colors"
                  name="fullName"
                  value={profile.fullName}
                  onChange={handleChange}
                  autoComplete="off"
                  spellCheck="false"
                />
              ) : (
                <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white mb-1">
                  {profile.fullName}
                </h1>
              )}

              {edit ? (
                <input
                  className="w-full text-xs sm:text-sm md:text-base font-medium border-b border-gray-300 bg-transparent focus:outline-none focus:border-gray-600 text-gray-800 transition-colors"
                  name="email"
                  type="email"
                  value={profile.email}
                  onChange={handleEmailChange}
                  autoComplete="email"
                />
              ) : (
                <p className="text-xs sm:text-sm text-gray-500 truncate">
                  {profile.email}
                </p>
              )}

              <p className="mt-3 text-xs sm:text-sm text-gray-500">
                Admin profile · Internal use only
              </p>
            </div>
          </div>
        </div>

        {/* MAIN CARD – details, similar tone to Owner layout */}
        <div className="w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 px-4 sm:px-6 md:px-8 lg:px-10 py-6 sm:py-8 md:py-9">
          {/* Details grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 md:gap-x-8 gap-y-3 sm:gap-y-4 mb-4 sm:mb-5">
            <div className={fieldBlock}>
              <label className={labelClass}>Admin Code</label>
              <div className={valueClass}>{profile.adminCode || "N/A"}</div>
            </div>

            <div className={fieldBlock}>
              <label className={labelClass}>Created at</label>
              <div className={valueClass}>
                {readableDate(profile.createdAt)}
              </div>
            </div>

            <div className={fieldBlock}>
              <label className={labelClass}>Phone</label>
              {edit ? (
                <input
                  className={inputClass}
                  name="phone"
                  value={profile.phone}
                  onChange={handleChange}
                  type="tel"
                />
              ) : (
                <div className={valueClass}>{profile.phone || "N/A"}</div>
              )}
            </div>

            <div className={fieldBlock}>
              <label className={labelClass}>Role</label>
              <div className={valueClass}>{profile.role || "Admin"}</div>
            </div>

            <div className={fieldBlock}>
              <label className={labelClass}>Status</label>
              <div className={valueClass}>{profile.status || "Active"}</div>
            </div>

            <div className={fieldBlock}>
              <label className={labelClass}>Updated at</label>
              <div className={valueClass}>
                {readableDate(profile.updatedAt)}
              </div>
            </div>

            {/* Password */}
            <div className={`${fieldBlock} md:col-span-2`}>
              <label className={labelClass}>Password</label>
              {edit ? (
                <input
                  className={inputClass}
                  name="password"
                  value={profile.password}
                  onChange={handleChange}
                  type="password"
                  minLength={6}
                />
              ) : (
                <span className="tracking-[0.35em] text-sm sm:text-base md:text-lg text-gray-800">
                  {profile.password && "●●●●●●●●"}
                </span>
              )}
            </div>

            {edit && (
              <div className={`${fieldBlock} md:col-span-2`}>
                <label className={labelClass}>Confirm password</label>
                <input
                  className={inputClass}
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  type="password"
                  minLength={6}
                />
              </div>
            )}
          </div>

          {/* Actions – right aligned like a panel footer */}
          {isEditable && (
            <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row gap-3 sm:gap-4 justify-end">
              {edit ? (
                <>
                  <button
                    type="button"
                    className="w-full sm:w-auto bg-gray-900 hover:bg-black text-white px-5 sm:px-7 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold shadow-md transition-colors"
                    onClick={handleSave}
                  >
                    Save changes
                  </button>
                  <button
                    type="button"
                    className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-gray-800 px-5 sm:px-7 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base shadow transition-colors"
                    onClick={() => {
                      setProfile(user);
                      setConfirmPassword("");
                      setEdit(false);
                    }}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="w-full sm:w-auto bg-gray-900 hover:bg-black text-white px-5 sm:px-7 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold shadow-md transition-colors"
                  onClick={() => setEdit(true)}
                >
                  Edit profile
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;
