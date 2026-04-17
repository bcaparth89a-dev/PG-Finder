import React, { useEffect, useState, useCallback } from "react";
import {
  doc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  updateDoc,
  arrayRemove,
  arrayUnion,
  addDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import ProfileCard from "../Owner'sDashboard/ProfileCard";
import { useNavigate } from "react-router-dom";

const FavouritesList = ({ tenantEmail }) => {
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);
  const [openOwnerId, setOpenOwnerId] = useState(null);
  const [profileStates, setProfileStates] = useState({});
  const navigate = useNavigate();
  const tenant = { email: tenantEmail };

  // Memoized fetch favourites function
  const fetchFavourites = useCallback(async () => {
    if (!tenantEmail) return;
    setLoading(true);
    try {
      const tenantDoc = await getDoc(doc(db, "tenants", tenantEmail));
      if (tenantDoc.exists()) {
        const favIds = tenantDoc.data().favourites || [];
        if (favIds.length === 0) {
          setFavourites([]);
          setLoading(false);
          return;
        }
        let ownersData = [];
        for (let i = 0; i < favIds.length; i += 10) {
          const batch = favIds.slice(i, i + 10);
          const ownersQuery = query(
            collection(db, "owners"),
            where("__name__", "in", batch)
          );
          const ownersSnapshot = await getDocs(ownersQuery);
          ownersData = ownersData.concat(
            ownersSnapshot.docs.map((docu) => ({
              id: docu.id,
              ...docu.data(),
            }))
          );
        }
        setFavourites(ownersData);
      } else {
        setFavourites([]);
      }
    } catch {
      setFavourites([]);
    }
    setLoading(false);
  }, [tenantEmail]);

  useEffect(() => {
    fetchFavourites();
  }, [fetchFavourites]);

  const fetchProfileState = useCallback(
    async (owner) => {
      if (!owner?.id || !tenant?.email) return;
      try {
        const tenantSnap = await getDoc(doc(db, "tenants", tenant.email));
        const favourited =
          tenantSnap.exists() &&
          Array.isArray(tenantSnap.data().favourites) &&
          tenantSnap.data().favourites.includes(owner.id);

        const rq = query(
          collection(db, "requests"),
          where("tenantEmail", "==", tenant.email),
          where("ownerId", "==", owner.id)
        );
        const reqSnap = await getDocs(rq);
        let requestStatus = null;
        let requestId = null;
        if (!reqSnap.empty) {
          requestStatus = reqSnap.docs[0].data().status;
          requestId = reqSnap.docs[0].id;
        }

        setProfileStates((prev) => ({
          ...prev,
          [owner.id]: {
            ...prev[owner.id],
            favourited,
            requestStatus,
            requestId,
            bookmarking: false,
            sending: false,
          },
        }));
      } catch (error) {
        console.error("Error fetching profile state:", error);
      }
    },
    [tenant.email]
  );

  const handleToggleProfile = (ownerId) => {
    setOpenOwnerId((prevId) => {
      const nextId = prevId === ownerId ? null : ownerId;
      if (nextId) {
        const owner = favourites.find((o) => o.id === ownerId);
        fetchProfileState(owner);
      }
      return nextId;
    });
  };

  const handleRemoveFavourite = async (ownerId) => {
    setRemovingId(ownerId);
    try {
      await updateDoc(doc(db, "tenants", tenant.email), {
        favourites: arrayRemove(ownerId),
      });
      setFavourites((prev) => prev.filter((pg) => pg.id !== ownerId));
      setOpenOwnerId(null);
    } catch (e) {
      alert("Could not remove favourite. Try again.");
    }
    setRemovingId(null);
  };

  const handleToggleProfileFavourite = async (ownerId) => {
    setProfileStates((prev) => ({
      ...prev,
      [ownerId]: { ...prev[ownerId], bookmarking: true },
    }));
    try {
      const ownerState = profileStates[ownerId];
      const userRef = doc(db, "tenants", tenant.email);
      if (ownerState?.favourited) {
        await updateDoc(userRef, { favourites: arrayRemove(ownerId) });
      } else {
        await updateDoc(userRef, { favourites: arrayUnion(ownerId) });
      }
      const owner = favourites.find((o) => o.id === ownerId);
      await fetchProfileState(owner);
    } catch (e) {
      alert("Error updating favourite!");
    }
    setProfileStates((prev) => ({
      ...prev,
      [ownerId]: { ...prev[ownerId], bookmarking: false },
    }));
  };

  const handleSendRequest = async (ownerId) => {
    setProfileStates((prev) => ({
      ...prev,
      [ownerId]: { ...prev[ownerId], sending: true },
    }));
    try {
      const owner = favourites.find((o) => o.id === ownerId);
      await addDoc(collection(db, "requests"), {
        ownerId: owner.id,
        ownerEmail: owner.email || owner.id,
        tenantEmail: tenant.email,
        tenantName: tenant.fullName || "",
        status: "pending",
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, "ownerNotifications"), {
        ownerEmail: owner.email || owner.id,
        text: `New request from ${tenant.fullName || tenant.email}`,
        type: "tenant_request",
        tenantEmail: tenant.email,
        createdAt: serverTimestamp(),
        isRead: false,
      });
      await fetchProfileState(owner);
    } catch {
      alert("Could not send request.");
    }
    setProfileStates((prev) => ({
      ...prev,
      [ownerId]: { ...prev[ownerId], sending: false },
    }));
  };

  const handleCancelRequest = async (ownerId) => {
    setProfileStates((prev) => ({
      ...prev,
      [ownerId]: { ...prev[ownerId], sending: true },
    }));
    try {
      const state = profileStates[ownerId];
      if (state?.requestId) {
        await deleteDoc(doc(db, "requests", state.requestId));
      }
      const owner = favourites.find((o) => o.id === ownerId);
      await fetchProfileState(owner);
    } catch {
      alert("Failed to cancel request.");
    }
    setProfileStates((prev) => ({
      ...prev,
      [ownerId]: { ...prev[ownerId], sending: false },
    }));
  };

  const handlePayment = (ownerId) => {
    navigate(`/payment/${tenant.email}/${ownerId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-6 p-12 bg-white rounded-3xl shadow-2xl border border-gray-200 max-w-sm w-full mx-4">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-gray-200 border-t-gray-900 rounded-full animate-spin"></div>
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Loading favourites
            </h3>
            <p className="text-gray-600 text-lg">Fetching your saved PGs</p>
          </div>
        </div>
      </div>
    );
  }

  if (!favourites.length) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-24 px-6 text-center bg-gray-50">
        <div className="w-32 h-32 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-12 shadow-xl border-4 border-gray-200">
          <svg
            className="w-16 h-16 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
        </div>
        <h2 className="text-4xl lg:text-5xl font-black text-gray-900 mb-6 px-4">
          No favourites yet
        </h2>
        <p className="text-xl text-gray-600 max-w-lg mx-auto leading-relaxed mb-12 px-4">
          Start exploring PG accommodations and add your favourites to keep
          track of the ones you love most.
        </p>
        <div className="bg-white rounded-2xl p-8 shadow-2xl border border-gray-200 max-w-md w-full">
          <p className="text-gray-700 text-lg font-medium">
            Tap the heart icon on any PG listing to save it
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 lg:py-12 px-4 sm:px-6 lg:px-8">
      {/* shrink overall width a bit on very large screens */}
      <div className="max-w-5xl xl:max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16 lg:mb-20 px-4">
          <div className="inline-flex items-center gap-3 bg-gray-100 px-8 py-4 rounded-3xl border-2 border-gray-200 mb-8">
            <div className="w-4 h-4 bg-gray-500 rounded-full animate-pulse"></div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-gray-900 leading-tight">
              Your Saved PGs
            </h1>
          </div>
          {/* limit subtitle width so it doesn’t look too short on huge screens */}
          <p className="text-xl text-gray-600 max-w-xl sm:max-w-2xl mx-auto leading-relaxed font-medium">
            Quick access to all PG accommodations you've marked as favourites
          </p>
          <p className="text-lg text-gray-500 mt-4 font-medium">
            {favourites.length} favourite{favourites.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Favourites Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-8 lg:gap-10">
          {favourites.map((owner) => {
            const profileState = profileStates[owner.id];
            return (
              <div
                key={owner.id}
                className="flex justify-center" // center each card
              >
                {/* constrain individual card width */}
                <div className="group relative bg-white border border-gray-200 rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 overflow-hidden w-full max-w-xl">
                  {/* Compact Card Header */}
                  <div className="p-6 lg:p-8">
                    <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                      <div className="flex-shrink-0 w-20 h-20 lg:w-24 lg:h-24 rounded-3xl bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center shadow-2xl border-4 border-white">
                        <span className="text-2xl lg:text-3xl font-black text-white tracking-tight">
                          {(owner.pgName || owner.fullName || "P")
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 lg:pr-4">
                        <button
                          type="button"
                          className="w-full text-left focus:outline-none p-0 hover:bg-gray-50 transition-all duration-300 rounded-2xl -m-3 p-3 group-hover:scale-[1.01]"
                          onClick={() => handleToggleProfile(owner.id)}
                        >
                          {/* truncate title so it never spills */}
                          <h3 className="text-xl lg:text-2xl font-bold text-gray-900 mb-3 leading-tight truncate">
                            {owner.pgName || owner.fullName || "Premier PG"}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                            <svg
                              className="w-4 h-4 flex-shrink-0"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fillRule="evenodd"
                                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                              />
                            </svg>
                            <p className="line-clamp-2 font-medium">
                              {owner.pgAddress ||
                                owner.address ||
                                "Premium accommodation location"}
                            </p>
                          </div>
                          {owner.rent && (
                            <div className="inline-flex items-center gap-2 bg-gray-100 text-gray-900 px-4 py-2 rounded-full text-sm font-bold border border-gray-300">
                              <span>₹{owner.rent}</span>
                              <span className="text-xs font-normal text-gray-700">
                                /month
                              </span>
                            </div>
                          )}
                        </button>
                      </div>

                      <button
                        className={`px-6 py-3 lg:px-7 lg:py-3.5 rounded-2xl font-semibold text-sm lg:text-base shadow-lg border-2 transition-all duration-300 flex items-center gap-2.5 ml-auto self-start lg:self-auto shrink-0 whitespace-nowrap ${
                          removingId === owner.id
                            ? "bg-gray-400 text-gray-500 cursor-not-allowed shadow-md border-gray-300"
                            : "bg-gray-900 text-white hover:bg-black shadow-gray-900/25 hover:shadow-gray-900/40 hover:scale-105 active:scale-95 border-gray-900 hover:border-black"
                        }`}
                        onClick={() => handleRemoveFavourite(owner.id)}
                        disabled={removingId === owner.id}
                      >
                        {removingId === owner.id ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Removing...</span>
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
                                strokeWidth={2.5}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                            <span>Remove</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expandable Profile Section */}
                  {openOwnerId === owner.id && (
                    <div className="border-t border-gray-200 bg-gray-50">
                      <div className="p-6 lg:p-8">
                        <div className="mb-10">
                          <ProfileCard ownerId={owner.id} />
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-1 gap-4 pt-8 border-t border-gray-200">
                          {/* Favourite button */}
                          <button
                            className={`group relative flex items-center justify-center gap-3 h-14 rounded-3xl text-base font-semibold border-2 transition-all duration-300 overflow-hidden ${
                              profileState?.favourited
                                ? "bg-gray-100 text-gray-900 border-gray-300 hover:border-gray-400 shadow-md hover:shadow-lg hover:-translate-y-0.5"
                                : "bg-white text-gray-900 border-gray-300 hover:border-gray-400 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                            } ${
                              profileState?.bookmarking
                                ? "opacity-60 cursor-not-allowed"
                                : ""
                            }`}
                            onClick={() =>
                              handleToggleProfileFavourite(owner.id)
                            }
                            disabled={profileState?.bookmarking}
                          >
                            <div
                              className={`w-5 h-5 transition-all ${
                                profileState?.favourited ? "scale-110" : ""
                              }`}
                            >
                              <svg
                                className="w-5 h-5"
                                fill={
                                  profileState?.favourited
                                    ? "currentColor"
                                    : "none"
                                }
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                                />
                              </svg>
                            </div>
                            <span>
                              {profileState?.favourited ? "Saved" : "Save PG"}
                            </span>
                            {profileState?.bookmarking && (
                              <div className="absolute inset-0 flex items-center justify-center bg-gray-500/20 backdrop-blur-sm">
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              </div>
                            )}
                          </button>

                          {/* Request Status Buttons */}
                          {profileState?.requestStatus === "accepted" ? (
                            <>
                              <button
                                className="group relative flex items-center justify-center gap-3 h-14 rounded-3xl text-base font-bold bg-gray-900 text-white border-2 border-gray-800 shadow-xl hover:shadow-2xl hover:bg-black hover:border-black hover:-translate-y-1 active:scale-95 transition-all duration-300 overflow-hidden"
                                onClick={() => handlePayment(owner.id)}
                              >
                                <svg
                                  className="w-5 h-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                                  />
                                </svg>
                                <span>Proceed to Payment</span>
                              </button>

                              <button
                                className="group flex items-center justify-center gap-3 h-14 rounded-3xl text-base font-semibold bg-gray-100 text-gray-900 border-2 border-gray-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 hover:border-gray-400 active:scale-95 transition-all duration-300"
                                onClick={() => handleCancelRequest(owner.id)}
                                disabled={profileState?.sending}
                              >
                                <svg
                                  className="w-5 h-5"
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
                                <span>
                                  {profileState?.sending
                                    ? "Cancelling..."
                                    : "Cancel Booking"}
                                </span>
                              </button>
                            </>
                          ) : profileState?.requestStatus === "pending" &&
                            profileState?.requestId ? (
                            <>
                              <div className="flex items-center justify-center gap-3 h-14 rounded-3xl text-base font-semibold bg-gray-100 text-gray-800 border-2 border-gray-300 shadow-lg">
                                <div className="w-6 h-6 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></div>
                                <span>Request Pending</span>
                              </div>

                              <button
                                className="flex items-center justify-center gap-3 h-14 rounded-3xl text-base font-semibold bg-gray-100 text-gray-900 border-2 border-gray-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 hover:border-gray-400 active:scale-95 transition-all duration-300"
                                onClick={() => handleCancelRequest(owner.id)}
                                disabled={profileState?.sending}
                              >
                                <svg
                                  className="w-5 h-5"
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
                                <span>
                                  {profileState?.sending
                                    ? "Cancelling..."
                                    : "Cancel Request"}
                                </span>
                              </button>
                            </>
                          ) : (
                            <button
                              className="group relative flex items-center justify-center gap-3 h-14 rounded-3xl text-base font-bold bg-gray-900 text-white border-2 border-gray-800 shadow-xl hover:shadow-2xl hover:bg-black hover:border-black hover:-translate-y-1 active:scale-95 transition-all duration-300 overflow-hidden"
                              onClick={() => handleSendRequest(owner.id)}
                              disabled={profileState?.sending}
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                                />
                              </svg>
                              <span>
                                {profileState?.sending
                                  ? "Sending..."
                                  : "Send Booking Request"}
                              </span>
                              {profileState?.sending && (
                                <div className="absolute inset-0 flex items-center justify-center bg-gray-500/20 backdrop-blur-sm">
                                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                </div>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FavouritesList;
