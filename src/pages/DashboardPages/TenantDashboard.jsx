import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import ProfileCard from "../../components/Tenant'sDashboard/ProfileCard";
import EditProfile from "../../components/Tenant'sDashboard/EditProfile";
import SearchPGNavBar from "../../components/Tenant'sDashboard/SearchPGNavBar";
import FavouritesList from "../../components/Tenant'sDashboard/FavouritesList";
import TenantNotifications from "../../components/Tenant'sDashboard/TenantNotifications";

const navItems = [
  {
    key: "profile",
    label: "Your Profile",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M6 20c0-2.2 2.7-4 6-4s6 1.8 6 4" />
      </svg>
    ),
  },
  {
    key: "editProfile",
    label: "Edit Profile",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5m-5-5 5 5m-5-5v5h5" />
      </svg>
    ),
  },
  {
    key: "browse",
    label: "Browse",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path d="M21 21l-4.35-4.35m0 0a7 7 0 1 0-9.9 0a7 7 0 0 0 9.9 0Z" />
      </svg>
    ),
  },
  {
    key: "favourites",
    label: "Favourites",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path d="M12 21l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6.28 3.64 4.5 6 4.5c1.54 0 3.04.99 3.57 2.36h1.87C14.96 5.49 16.46 4.5 18 4.5c2.36 0 4 1.78 4 4 0 3.78-3.4 6.86-8.55 11.18L12 21z" />
      </svg>
    ),
  },
  {
    key: "notifications",
    label: "Notifications",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11c0-3.07-1.64-5.64-5-6.32V4a2 2 0 1 0-4 0v.68C5.64 5.36 4 7.93 4 11v3.159c0 .538-.214 1.055-.595 1.436L2 17h5m5 0v1a3 3 0 1 1-6 0v-1m6 0H9" />
      </svg>
    ),
  },
];

const TenantDashboard = () => {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(true);
  const [selectedPG, setSelectedPG] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchTenantDetails = async () => {
      setLoading(true);
      const stored =
        localStorage.getItem("user") || sessionStorage.getItem("user");
      if (!stored) {
        setUser(null);
        setLoading(false);
        return;
      }
      const { email } = JSON.parse(stored);
      try {
        const tenantDoc = await getDoc(doc(db, "tenants", email));
        if (tenantDoc.exists()) {
          setUser({ id: email, ...tenantDoc.data() });
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
      setLoading(false);
    };
    fetchTenantDetails();
  }, []);

  const handleProfileUpdate = async (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
    sessionStorage.setItem("user", JSON.stringify(updatedUser));
    try {
      await updateDoc(doc(db, "tenants", updatedUser.id), updatedUser);
    } catch (error) {
      console.error("Error updating user:", error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    sessionStorage.removeItem("user");
    navigate("/user-selection", { replace: true });
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="flex flex-col w-20 sm:w-24 md:w-56 lg:w-64 bg-black border-r border-gray-700 min-h-screen flex-shrink-0 overflow-hidden">
        {/* top logo */}
        <div className="h-20 sm:h-24 border-b border-gray-700 flex items-center justify-center flex-shrink-0">
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-2xl bg-gray-100 shadow">
              <svg
                className="w-6 h-6 sm:w-8 sm:h-8 text-black"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <rect width="24" height="24" rx="6" />
              </svg>
            </div>
            <div className="hidden sm:flex flex-col items-center leading-tight">
              <span className="font-bold text-xs sm:text-sm md:text-base text-gray-100 tracking-wide text-center">
                PG Finder
              </span>
              <span className="text-gray-300 text-[10px] sm:text-xs text-center">
                Tenant Panel
              </span>
            </div>
          </div>
        </div>

        {/* user avatar */}
        <div className="p-4 sm:p-5 md:p-6 border-b border-gray-700 flex flex-col items-center gap-2 flex-shrink-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-900 rounded-full flex items-center justify-center text-base sm:text-xl font-bold text-gray-300 uppercase">
            {user?.fullName?.charAt(0) ?? "T"}
          </div>
          <div className="hidden sm:flex flex-col items-center leading-tight">
            <p className="font-semibold text-xs sm:text-sm md:text-base text-white text-center">
              {user?.fullName ?? "Tenant Name"}
            </p>
            <p className="text-gray-400 text-[10px] sm:text-xs text-center">
              Tenant
            </p>
          </div>
        </div>

        {/* nav */}
        <nav className="flex-1 min-h-0 overflow-y-auto py-2 px-2 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-900 scrollbar-thumb-rounded scrollbar-track-rounded">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setActiveTab(item.key);
                setSelectedPG(null);
              }}
              className={`w-full flex items-center justify-center px-3 py-3 mb-2 rounded-3xl transition-all duration-200 hover:scale-105 ${
                activeTab === item.key
                  ? "bg-white text-black shadow-xl scale-105 font-bold"
                  : "text-gray-300 hover:bg-gray-800 hover:text-gray-100"
              }`}
            >
              <span className="text-xl sm:text-2xl md:text-2xl lg:text-3xl flex-shrink-0">
                {item.icon}
              </span>
            </button>
          ))}
        </nav>

        {/* bottom welcome + logout */}
        <div className="border-t border-gray-700 p-3 sm:p-4 space-y-3 flex-shrink-0">
          <p className="text-xs sm:text-sm text-gray-300 text-center leading-snug break-words">
            Welcome,&nbsp;
            <span className="font-semibold">{user?.fullName ?? "Tenant"}</span>
          </p>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1 py-1.5 sm:py-2 md:py-3 px-2 sm:px-3 rounded-lg sm:rounded-xl bg-red-600 hover:bg-red-700 text-[10px] sm:text-xs md:text-sm font-semibold text-white transition-all duration-200 hover:scale-105"
          >
            <svg
              className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path d="M17 16l4-4m0 0l-4-4m4 4H7M7 16v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen bg-gray-50 overflow-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200 scrollbar-thumb-rounded scrollbar-track-rounded scrollbar-x scrollbar-y">
        <header className="sticky top-0 w-full bg-white/90 backdrop-blur-md border-b border-gray-200 z-10 flex-shrink-0 px-3 sm:px-4 md:px-8 py-3 md:py-6">
          <div className="flex justify-end">
            <div className="text-right">
              <p className="text-gray-600 text-xs sm:text-sm">Welcome back,</p>
              <p className="font-semibold text-gray-900 text-sm sm:text-base md:text-lg">
                {user?.fullName ?? "Tenant"}
              </p>
            </div>
          </div>
        </header>

        <div className="w-full h-full p-3 sm:p-4 md:p-6 lg:p-8 min-h-0 overflow-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200 scrollbar-thumb-rounded scrollbar-track-rounded scrollbar-x scrollbar-y">
          <div className="w-full flex justify-center items-start">
            <div className="w-full max-w-7xl">
              {activeTab === "profile" ? (
                loading ? (
                  <div className="flex items-center justify-center h-64">
                    <span className="text-gray-400 text-base sm:text-lg md:text-xl font-medium animate-pulse">
                      Loading user...
                    </span>
                  </div>
                ) : user ? (
                  <ProfileCard user={user} isTenant={true} />
                ) : (
                  <div className="flex items-center justify-center h-64">
                    <span className="text-red-600 text-sm sm:text-base md:text-lg">
                      No tenant information found.
                    </span>
                  </div>
                )
              ) : activeTab === "editProfile" ? (
                user && (
                  <EditProfile
                    user={user}
                    onProfileUpdate={handleProfileUpdate}
                  />
                )
              ) : activeTab === "browse" ? (
                <SearchPGNavBar
                  onSelectPG={setSelectedPG}
                  selectedPG={selectedPG}
                />
              ) : activeTab === "favourites" ? (
                <FavouritesList
                  tenantEmail={user?.email}
                  onSelectOwner={setSelectedPG}
                />
              ) : activeTab === "notifications" ? (
                <TenantNotifications tenantEmail={user?.email} />
              ) : null}
              {(activeTab === "browse" || activeTab === "favourites") &&
                selectedPG && (
                  <div className="mt-8">
                    <ProfileCard user={selectedPG} isTenant={false} />
                  </div>
                )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TenantDashboard;
