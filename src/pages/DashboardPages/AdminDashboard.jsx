import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import ProfileCard from "../../components/Admin'sDashboard/ProfileCard";
import Verification from "../../components/Admin'sDashboard/Verification";
import Users from "../../components/Admin'sDashboard/Users";
import AdminNotification from "../../components/Admin'sDashboard/AdminNotification";

// Nav items matching OwnerDashboard exactly (with gray icons)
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
    key: "verification",
    label: "Verification",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
  {
    key: "users",
    label: "Users",
    icon: (
      <svg
        className="w-6 h-6 sm:w-8 sm:h-8 text-gray-100"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <path d="M15 17v2a3 3 0 01-3 3 3 3 0 01-3-3v-2m6 0a6 6 0 00-12 0v2a3 3 0 003 3h6a3 3 0 003-3v-2z" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    key: "notification",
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

const AdminDashboard = () => {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdminDetails = async () => {
      setLoading(true);
      const stored =
        localStorage.getItem("user") || sessionStorage.getItem("user");
      if (!stored) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const { email } = JSON.parse(stored);
        const adminDoc = await getDoc(doc(db, "admins", email));
        if (adminDoc.exists()) {
          setUser({ id: email, ...adminDoc.data() });
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
      setLoading(false);
    };
    fetchAdminDetails();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("user");
    sessionStorage.removeItem("user");
    navigate("/user-selection", { replace: true });
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-auto">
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
                Admin Panel
              </span>
            </div>
          </div>
        </div>

        {/* user avatar */}
        <div className="p-4 sm:p-5 md:p-6 border-b border-gray-700 flex flex-col items-center gap-2 flex-shrink-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-900 rounded-full flex items-center justify-center text-base sm:text-xl font-bold text-gray-300 uppercase">
            {user?.fullName?.charAt(0) ?? "A"}
          </div>
          <div className="hidden sm:flex flex-col items-center leading-tight">
            <p className="font-semibold text-xs sm:text-sm md:text-base text-white text-center">
              {user?.fullName ?? "Admin Name"}
            </p>
            <p className="text-gray-400 text-[10px] sm:text-xs text-center">
              Admin
            </p>
          </div>
        </div>

        {/* nav */}
        <nav className="flex-1 min-h-0 overflow-y-auto py-2 px-2 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-900 scrollbar-thumb-rounded scrollbar-track-rounded">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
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
            <span className="font-semibold">{user?.fullName ?? "Admin"}</span>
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
      <main className="flex-1 min-h-screen bg-gray-50 overflow-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200 scrollbar-thumb-rounded scrollbar-track-rounded">
        <header className="sticky top-0 w-full bg-white/90 backdrop-blur-md border-b border-gray-200 z-10 flex-shrink-0 px-3 sm:px-4 md:px-8 py-3 md:py-6">
          <div className="flex justify-end">
            <div className="text-right">
              <p className="text-gray-600 text-xs sm:text-sm">Welcome back,</p>
              <p className="font-semibold text-gray-900 text-sm sm:text-base md:text-lg">
                {user?.fullName ?? "Admin"}
              </p>
            </div>
          </div>
        </header>

        <div className="w-full h-full p-3 sm:p-4 md:p-6 lg:p-8 min-h-0 overflow-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200 scrollbar-thumb-rounded scrollbar-track-rounded">
          {activeTab === "profile" && user && (
            <div className="w-full">
              <ProfileCard
                user={user}
                updateLocalUser={(updatedUser) => {
                  setUser(updatedUser);
                  localStorage.setItem("user", JSON.stringify(updatedUser));
                  sessionStorage.setItem("user", JSON.stringify(updatedUser));
                }}
                isEditable
              />
            </div>
          )}
          {activeTab === "verification" && (
            <div className="w-full">
              <Verification />
            </div>
          )}
          {activeTab === "users" && (
            <div className="w-full">
              <Users />
            </div>
          )}
          {activeTab === "notification" && (
            <div className="w-full">
              <AdminNotification />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
