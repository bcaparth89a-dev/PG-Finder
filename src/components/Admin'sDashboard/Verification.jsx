import React, { useEffect, useState } from "react";
import { db } from "../../firebase";
import {
  collection,
  getDocs,
  updateDoc,
  doc,
  getDoc,
} from "firebase/firestore";
import ProfileCard from "../Owner'sDashboard/ProfileCard";
import TenantProfileCard from "../Tenant'sDashboard/ProfileCard";

const Verification = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState(null);
  const [mainTab, setMainTab] = useState("tenant");
  const [subTab, setSubTab] = useState("verified");

  const statusColors = {
    verified: "bg-emerald-50 border-emerald-200 text-emerald-800",
    notVerified: "bg-amber-50 border-amber-200 text-amber-800",
  };

  useEffect(() => {
    async function fetchRequests() {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, "adminRequests"));
        setRequests(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter(
              (req) => req.userType === "owner" || req.userType === "tenant"
            )
        );
      } catch (error) {
        console.error("Error fetching requests:", error);
        setRequests([]);
      }
      setLoading(false);
    }
    fetchRequests();
  }, []);

  const tenantRequests = requests.filter((req) => req.userType === "tenant");
  const ownerRequests = requests.filter((req) => req.userType === "owner");

  const tenant_verified = tenantRequests.filter((req) => req.verified);
  const tenant_unverified = tenantRequests.filter((req) => !req.verified);

  const owner_verified = ownerRequests.filter((req) => req.verified);
  const owner_unverified = ownerRequests.filter((req) => !req.verified);

  let currentRequests = [];
  if (mainTab === "tenant") {
    if (subTab === "verified") currentRequests = tenant_verified;
    else if (subTab === "unverified") currentRequests = tenant_unverified;
    else if (subTab === "all") currentRequests = tenantRequests;
  } else {
    if (subTab === "verified") currentRequests = owner_verified;
    else if (subTab === "unverified") currentRequests = owner_unverified;
    else if (subTab === "all") currentRequests = ownerRequests;
  }

  const handleToggleVerify = async (req) => {
    await updateDoc(doc(db, "adminRequests", req.id), {
      verified: !req.verified,
    });
    const collectionName = req.userType === "owner" ? "owners" : "tenants";
    await updateDoc(doc(db, collectionName, req.userId), {
      verified: !req.verified,
    });
    setRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, verified: !r.verified } : r))
    );
  };

  const handleShowProfile = async (userType, userId) => {
    setProfileLoading(true);
    setShowProfile(null);
    const collectionName = userType === "owner" ? "owners" : "tenants";
    try {
      if (userType === "tenant") {
        const docSnap = await getDoc(doc(db, collectionName, userId));
        if (docSnap.exists()) {
          setShowProfile({
            userType,
            profile: { id: docSnap.id, ...docSnap.data() },
          });
        } else {
          setShowProfile({ userType, profile: null });
        }
      } else {
        setShowProfile({ userType, userId });
      }
    } finally {
      setProfileLoading(false);
    }
  };

  const mainTabs = [
    { key: "tenant", label: "Tenants", count: tenantRequests.length },
    { key: "owner", label: "Owners", count: ownerRequests.length },
  ];

  const subTabsTenant = [
    { key: "verified", label: "Verified", count: tenant_verified.length },
    { key: "unverified", label: "Pending", count: tenant_unverified.length },
    { key: "all", label: "All", count: tenantRequests.length },
  ];

  const subTabsOwner = [
    { key: "verified", label: "Verified", count: owner_verified.length },
    { key: "unverified", label: "Pending", count: owner_unverified.length },
    { key: "all", label: "All", count: ownerRequests.length },
  ];

  const currentSubTabs = mainTab === "tenant" ? subTabsTenant : subTabsOwner;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100">
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Verification Dashboard
            </h1>
            <p className="mt-2 text-slate-600 text-lg font-medium">
              Manage tenant and owner verification requests
            </p>
          </div>
          <div className="bg-slate-900 text-white px-6 py-3 rounded-xl shadow-lg font-semibold text-lg min-w-[160px] text-center">
            {requests.length} Total Requests
          </div>
        </div>

        {/* Main Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 -mx-1">
          {mainTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setMainTab(tab.key);
                setSubTab("verified");
              }}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 shadow-sm border-2 ${
                mainTab === tab.key
                  ? "bg-slate-900 text-white border-slate-900 shadow-lg transform scale-105"
                  : "bg-white/80 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300 hover:shadow-md hover:scale-[1.02]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-xs bg-slate-200/50 px-2 py-1 rounded-full min-w-[28px]">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Sub Tabs */}
        <div className="flex flex-wrap gap-2 mb-10 -mx-1 border-b border-slate-200 pb-4">
          {currentSubTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSubTab(tab.key)}
              className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm border border-slate-200 ${
                subTab === tab.key
                  ? "bg-slate-900 text-white border-slate-900 shadow-lg transform -translate-y-1"
                  : "bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:shadow-md"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
                  subTab === tab.key
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Requests Grid */}
        <div className="space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900 mx-auto"></div>
              <div className="ml-4 text-lg text-slate-600 font-medium">
                Loading requests...
              </div>
            </div>
          ) : currentRequests.length === 0 ? (
            <div className="text-center py-24">
              <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                <svg
                  className="w-12 h-12 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                No requests found
              </h3>
              <p className="text-slate-600 text-lg">
                {subTab === "verified"
                  ? "No verified requests in this category."
                  : subTab === "unverified"
                  ? "No pending requests in this category."
                  : "No requests available."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6">
              {currentRequests.map((req) => (
                <div
                  key={req.id}
                  className="group bg-white border border-slate-200 rounded-3xl shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 overflow-hidden"
                >
                  <div className="p-8">
                    {/* User Avatar & Info */}
                    <div className="flex items-start gap-4 mb-6">
                      <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 flex items-center justify-center shadow-xl border-4 border-white">
                        <span className="text-2xl font-black text-white uppercase tracking-wider">
                          {req.fullName?.charAt(0) ?? req.email.charAt(0)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-black text-xl text-slate-900 truncate group-hover:text-slate-950 mb-1">
                          {req.fullName || req.email}
                        </h3>
                        <p className="text-slate-600 font-semibold truncate mb-1">
                          {req.email}
                        </p>
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 text-slate-800 text-sm font-bold rounded-full">
                          <div className="w-2 h-2 rounded-full bg-slate-500"></div>
                          <span>
                            {req.userType === "owner"
                              ? "Property Owner"
                              : "Tenant"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-3">
                      <span
                        className={`px-4 py-2 rounded-2xl text-xs font-black border-2 shadow-sm ${
                          req.verified
                            ? statusColors.verified
                            : statusColors.notVerified
                        }`}
                      >
                        {req.verified ? "✓ VERIFIED" : "⏳ PENDING"}
                      </span>

                      <button
                        className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-sm shadow-xl hover:shadow-2xl transform hover:-translate-y-0.5 transition-all duration-200 border border-slate-900"
                        onClick={() =>
                          handleShowProfile(req.userType, req.userId)
                        }
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.5h3m1.834-7.166a3.499 3.499 0 110-4.667m-2.5 1.667h6M14 15H6"
                          />
                        </svg>
                        Profile
                      </button>

                      <button
                        className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-sm shadow-xl hover:shadow-2xl transform hover:-translate-y-0.5 transition-all duration-200 border-2 ${
                          req.verified
                            ? "bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200 hover:border-slate-400"
                            : "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 hover:border-emerald-700"
                        }`}
                        onClick={() => handleToggleVerify(req)}
                      >
                        {req.verified ? (
                          <>
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728"
                              />
                            </svg>
                            Unverify
                          </>
                        ) : (
                          <>
                            <svg
                              className="w-4 h-4"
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
                            Verify
                          </>
                        )}
                      </button>

                      {req.paymentScreenshotURL && (
                        <button
                          className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm shadow-xl hover:shadow-2xl transform hover:-translate-y-0.5 transition-all duration-200 border border-slate-800"
                          onClick={() =>
                            setPaymentScreenshotUrl(req.paymentScreenshotURL)
                          }
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                            />
                          </svg>
                          Payment Proof
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Profile Modal */}
      {showProfile && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 bg-black/60 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white w-full max-w-6xl max-h-[90vh] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="sticky top-0 bg-white border-b border-slate-200 z-10 p-6">
              <button
                className="group ml-auto p-2 rounded-2xl hover:bg-slate-100 transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold"
                onClick={() => setShowProfile(null)}
                aria-label="Close modal"
              >
                <svg
                  className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[70vh]">
              {profileLoading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
                  <div className="ml-6 text-lg text-slate-600 font-semibold">
                    Loading profile details...
                  </div>
                </div>
              ) : showProfile.userType === "owner" ? (
                <ProfileCard ownerId={showProfile.userId} />
              ) : showProfile.profile ? (
                <TenantProfileCard user={showProfile.profile} />
              ) : (
                <div className="text-center py-16">
                  <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                    <svg
                      className="w-12 h-12 text-slate-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 mb-2">
                    Profile Not Found
                  </h3>
                  <p className="text-slate-600 text-lg max-w-md mx-auto">
                    The requested user profile could not be located in our
                    database.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payment Screenshot Modal */}
      {paymentScreenshotUrl && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden border border-slate-200">
            <div className="p-8 pb-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-black text-slate-900">
                  Payment Screenshot
                </h3>
                <button
                  onClick={() => setPaymentScreenshotUrl(null)}
                  className="p-3 rounded-2xl hover:bg-slate-100 transition-all duration-200 shadow-sm hover:shadow-md text-slate-500 hover:text-slate-900 font-bold"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="max-h-[60vh] overflow-auto rounded-2xl border-4 border-slate-100 bg-slate-50 p-4">
                <img
                  src={paymentScreenshotUrl}
                  alt="Payment proof screenshot"
                  className="w-full h-auto max-h-[60vh] object-contain rounded-xl shadow-2xl"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Verification;
