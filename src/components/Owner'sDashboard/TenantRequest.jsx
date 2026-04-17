import React, { useEffect, useState } from "react";
import { db } from "../../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  getDoc as getFirestoreDoc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import ProfileCard from "../Tenant'sDashboard/ProfileCard";

const statusClasses = {
  accepted: "bg-green-100 text-green-700 border-green-400",
  rejected: "bg-red-100 text-red-700 border-red-400",
  pending: "bg-yellow-100 text-yellow-700 border-yellow-400",
};

const tabList = [
  { key: "accepted", label: "Accepted Requests" },
  { key: "unaccepted", label: "Unaccepted Requests" },
  { key: "all", label: "All Requests" },
];

const TenantRequest = ({ ownerEmail }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("accepted");

  useEffect(() => {
    if (!ownerEmail) return;
    const fetchRequests = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, "requests"),
          where("ownerEmail", "==", ownerEmail)
        );
        const snap = await getDocs(q);
        setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch {
        setRequests([]);
      }
      setLoading(false);
    };
    fetchRequests();
  }, [ownerEmail]);

  // Data partitioning for tabs
  const accepted = requests.filter((req) => req.status === "accepted");
  const unaccepted = requests.filter((req) => req.status !== "accepted");
  const all = requests;

  let renderList = [];
  if (activeTab === "accepted") renderList = accepted;
  else if (activeTab === "unaccepted") renderList = unaccepted;
  else renderList = all;

  const handleToggleAccept = async (req) => {
    const newStatus = req.status === "accepted" ? "rejected" : "accepted";
    await updateDoc(doc(db, "requests", req.id), { status: newStatus });
    setRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: newStatus } : r))
    );
    const notifText =
      newStatus === "accepted"
        ? `Your request has been accepted by ${req.ownerEmail}.`
        : `Your request has been rejected by ${req.ownerEmail}.`;
    await addDoc(collection(db, "tenantNotifications"), {
      tenantEmail: req.tenantEmail,
      text: notifText,
      type: newStatus === "accepted" ? "request_accepted" : "request_rejected",
      createdAt: serverTimestamp(),
      isRead: false,
      relatedOwnerId: req.ownerId,
    });
  };

  const handleShowProfile = async (email) => {
    setProfileLoading(true);
    setShowProfile(null);
    try {
      const docSnap = await getFirestoreDoc(doc(db, "tenants", email));
      if (docSnap.exists()) {
        setShowProfile({
          email,
          profile: { id: docSnap.id, ...docSnap.data() },
        });
      } else {
        setShowProfile({ email, profile: null });
      }
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-2 sm:px-4 lg:px-8 py-6 sm:py-10">
      {/* Responsive Title */}
      <h2 className="text-2xl sm:text-3xl font-extrabold mb-6 sm:mb-8 text-gray-800 text-center tracking-tight">
        Tenant Requests
      </h2>

      {/* Responsive Tabs - Stack on mobile */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mb-6 sm:mb-8">
        {tabList.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 sm:px-6 py-2.5 rounded-t-lg sm:rounded-t-lg font-semibold focus:outline-none drop-shadow border-b-2 transition-all ${
              activeTab === tab.key
                ? "bg-gray-800 text-white border-gray-800"
                : "bg-gray-100 text-gray-800 border-transparent hover:bg-gray-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Requests Container */}
      {loading ? (
        <div className="text-center text-gray-800 font-semibold animate-pulse py-16 sm:py-24 text-lg sm:text-xl">
          Loading...
        </div>
      ) : renderList.length === 0 ? (
        <div className="text-center text-gray-400 text-lg sm:text-xl font-semibold bg-white rounded-2xl shadow p-8 sm:p-12 mt-6 sm:mt-10">
          No tenant requests.
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:gap-5">
          {renderList.map((req) => (
            /* Responsive Card - Stack buttons vertically on mobile */
            <div
              key={req.id}
              className="bg-white border border-gray-200 rounded-2xl shadow p-4 sm:p-6 hover:shadow-2xl transition-all hover:scale-[1.02] sm:hover:scale-102 flex flex-col sm:flex-row sm:items-center sm:gap-6"
            >
              {/* Responsive Avatar */}
              <div className="flex justify-center sm:shrink-0 mb-4 sm:mb-0">
                <div className="bg-gray-100 rounded-full w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center shadow">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-7 h-7 sm:w-9 sm:h-9 text-gray-700"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5.121 17.804A11.954 11.954 0 0112 15c2.485 0 4.779.755 6.879 2.05M15 10a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </div>
              </div>

              {/* Content Section */}
              <div className="flex-1 min-w-0 mb-4 sm:mb-0">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
                  <span className="font-bold text-lg sm:text-xl text-gray-900 truncate mb-1 sm:mb-0">
                    {req.tenantName || req.tenantEmail}
                  </span>
                  <span
                    className={`border px-3 py-1 sm:px-4 sm:py-1 rounded-full text-xs sm:text-sm font-semibold uppercase tracking-wide ${
                      statusClasses[req.status] || statusClasses.pending
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                <div className="text-sm sm:text-base text-gray-700 truncate mt-1">
                  {req.tenantEmail}
                </div>
                <div className="text-xs sm:text-sm text-gray-400 mt-1 sm:mt-0.5">
                  Requested:{" "}
                  {req.createdAt?.toDate?.().toLocaleString?.() ?? "N/A"}
                </div>
              </div>

              {/* Responsive Buttons - Stack vertically on mobile */}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 sm:ml-4 w-full sm:w-auto">
                <button
                  className="flex items-center justify-center px-3 py-2 sm:px-4 sm:py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm sm:text-base font-semibold shadow transition w-full sm:w-auto"
                  onClick={() => handleShowProfile(req.tenantEmail)}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2 text-white flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12H9m12 0A9 9 0 11 3 12a9 9 0 0118 0z"
                    />
                  </svg>
                  View
                </button>
                <button
                  className={`flex items-center justify-center px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-sm sm:text-base font-bold shadow transition w-full sm:w-auto ${
                    req.status === "accepted"
                      ? "bg-red-600 hover:bg-red-800 text-white"
                      : "bg-green-600 hover:bg-green-800 text-white"
                  }`}
                  onClick={() => handleToggleAccept(req)}
                >
                  {req.status === "accepted" ? (
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2 text-white flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M18.364 5.636l-12.728 12.728M5.636 5.636l12.728 12.728"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2 text-white flex-shrink-0"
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
                  )}
                  {req.status === "accepted" ? "Reject" : "Accept"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Responsive Modal */}
      {showProfile && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50 p-4">
          <div className="bg-white w-full max-w-lg max-h-[90vh] p-4 sm:p-6 rounded-2xl shadow-2xl border relative overflow-y-auto">
            <button
              className="absolute top-3 right-3 sm:top-2 sm:right-2 text-gray-600 hover:text-red-600 text-xl sm:text-2xl z-10"
              onClick={() => setShowProfile(null)}
            >
              &times;
            </button>
            {profileLoading ? (
              <div className="text-center text-gray-700 py-8 sm:py-10 text-lg sm:text-xl font-medium">
                Loading profile...
              </div>
            ) : showProfile.profile ? (
              <ProfileCard user={showProfile.profile} />
            ) : (
              <div className="text-red-600 text-center py-6 sm:py-8 text-base sm:text-lg">
                Tenant profile not found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TenantRequest;
