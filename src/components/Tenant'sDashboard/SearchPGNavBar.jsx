import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  addDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../../firebase";
import ProfileCard from "../Owner'sDashboard/ProfileCard";
import { useNavigate } from "react-router-dom";

const highlightMatch = (text, highlight) => {
  if (!highlight) return text;
  const regex = new RegExp(`(${highlight})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, i) =>
    part.toLowerCase() === highlight.toLowerCase() ? (
      <mark
        key={i}
        className="bg-amber-300 text-amber-900 rounded-[4px] px-1 font-semibold"
      >
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
};

const deduplicate = (arr) => {
  const map = new Map();
  (arr || []).forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
};

const isCoordinateSearch = (search = "") =>
  /^-?([0-9]{1,2})\.\d{2,10}\s*,\s*-?([0-9]{1,3})\.\d{2,10}$/.test(
    search.trim()
  );

const parseCoords = (coordsStr) => {
  const [lat, lng] = coordsStr
    .split(",")
    .map((v) => parseFloat((v || "").trim()));
  return [lat, lng];
};

const isNearby = (pgLat, pgLng, inputLat, inputLng) => {
  if (!pgLat || !pgLng) return false;
  const R = 6371;
  const dLat = ((inputLat - pgLat) * Math.PI) / 180;
  const dLng = ((inputLng - pgLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((pgLat * Math.PI) / 180) *
      Math.cos((inputLat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return d < 1.2;
};

const comprehensiveSearch = async (searchTerm) => {
  const s = searchTerm.trim().toLowerCase();
  let allResults = [];

  try {
    const allOwnersSnapshot = await getDocs(collection(db, "owners"));

    allOwnersSnapshot.forEach((doc) => {
      const data = doc.data();
      const pgData = { id: doc.id, ...data };

      const searchableFields = [
        data.pgName || "",
        data.pgAddress || "",
        data.ownerName || "",
        data.ownerEmail || "",
        data.phone || "",
        data.city || "",
        data.state || "",
        data.pincode || "",
        data.landmark || "",
        data.description || "",
      ];

      const matchFound = searchableFields.some((field) =>
        field.toLowerCase().includes(s)
      );

      if (matchFound) {
        allResults.push(pgData);
      }
    });

    return deduplicate(allResults);
  } catch (error) {
    console.error("Comprehensive search error:", error);
    return [];
  }
};

const SearchPGNavBar = () => {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(true);
  const [selectedOwner, setSelectedOwner] = useState(null);
  const [favourited, setFavourited] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const [requestId, setRequestId] = useState(null);
  const [sending, setSending] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [tab, setTab] = useState("recommendations");

  const searchInputRef = useRef(null);
  const navigate = useNavigate();
  const tenant = JSON.parse(
    localStorage.getItem("user") || sessionStorage.getItem("user") || "{}"
  );

  const loadRecommendations = useCallback(async () => {
    setLoadingRecommendations(true);
    try {
      const recQuery = query(
        collection(db, "owners"),
        orderBy("createdAt", "desc"),
        limit(8)
      );
      const snapshot = await getDocs(recQuery);
      const recs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setRecommendations(deduplicate(recs));
    } catch (error) {
      console.error("Error loading recommendations:", error);
    }
    setLoadingRecommendations(false);
  }, []);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleSearchInputChange = (val) => {
    setSearch(val);
    if (val.trim().length < 2) {
      setResults([]);
      setShowResults(false);
    }
  };

  const handleSearch = useCallback(async (val) => {
    if ((val || "").trim().length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }

    setLoading(true);
    setShowResults(true);
    setTab("search");

    let found = [];

    try {
      if (isCoordinateSearch(val)) {
        const [inputLat, inputLng] = parseCoords(val);
        const ownersSnapshot = await getDocs(collection(db, "owners"));
        ownersSnapshot.forEach((docu) => {
          const data = docu.data();
          if (
            data.latitude &&
            data.longitude &&
            isNearby(
              parseFloat(data.latitude),
              parseFloat(data.longitude),
              inputLat,
              inputLng
            )
          ) {
            found.push({ id: docu.id, ...data });
          }
        });
      } else {
        found = await comprehensiveSearch(val);
      }

      setResults(deduplicate(found));
    } catch (error) {
      console.error("Search error:", error);
    }
    setLoading(false);
  }, []);

  const handleKeyPress = useCallback(
    (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSearch(search);
        searchInputRef.current?.focus();
      }
    },
    [search, handleSearch]
  );

  useEffect(() => {
    const input = searchInputRef.current;
    if (input) {
      input.addEventListener("keydown", handleKeyPress);
      return () => input.removeEventListener("keydown", handleKeyPress);
    }
  }, [handleKeyPress]);

  const handleSelectPG = (pg) => {
    setSelectedOwner(pg);
    setTab("details");
  };

  useEffect(() => {
    if (!selectedOwner || !tenant?.email) {
      setFavourited(false);
      setRequestStatus(null);
      setRequestId(null);
      return;
    }
    const fetchStates = async () => {
      try {
        const tenantSnap = await getDoc(doc(db, "tenants", tenant.email));
        setFavourited(
          tenantSnap.exists() &&
            Array.isArray(tenantSnap.data().favourites) &&
            tenantSnap.data().favourites.includes(selectedOwner.id)
        );
        const rq = query(
          collection(db, "requests"),
          where("tenantEmail", "==", tenant.email),
          where("ownerId", "==", selectedOwner.id)
        );
        const reqSnap = await getDocs(rq);
        if (!reqSnap.empty) {
          setRequestStatus(reqSnap.docs[0].data().status);
          setRequestId(reqSnap.docs[0].id);
        } else {
          setRequestStatus(null);
          setRequestId(null);
        }
      } catch (error) {
        console.error("Error fetching states:", error);
      }
    };
    fetchStates();
  }, [selectedOwner, tenant?.email, sending]);

  const handleToggleFavourite = async () => {
    if (!tenant.email) return;
    setBookmarking(true);
    try {
      const userRef = doc(db, "tenants", tenant.email);
      if (favourited) {
        await updateDoc(userRef, { favourites: arrayRemove(selectedOwner.id) });
        setFavourited(false);
      } else {
        await updateDoc(userRef, { favourites: arrayUnion(selectedOwner.id) });
        setFavourited(true);
      }
    } catch {
      alert("Error updating favourites!");
    }
    setBookmarking(false);
  };

  const handleSendRequest = async () => {
    setSending(true);
    try {
      await addDoc(collection(db, "requests"), {
        ownerId: selectedOwner.id,
        ownerEmail: selectedOwner.email || selectedOwner.id,
        tenantEmail: tenant.email,
        tenantName: tenant.fullName || "",
        status: "pending",
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, "ownerNotifications"), {
        ownerEmail: selectedOwner.email || selectedOwner.id,
        text: `New request from ${tenant.fullName || tenant.email}`,
        type: "tenant_request",
        tenantEmail: tenant.email,
        createdAt: serverTimestamp(),
        isRead: false,
      });
      setRequestStatus("pending");
    } catch {
      alert("Could not send request.");
    }
    setSending(false);
  };

  const handleCancelRequest = async () => {
    if (!requestId) return;
    setSending(true);
    try {
      await deleteDoc(doc(db, "requests", requestId));
      setRequestStatus(null);
      setRequestId(null);
    } catch {
      alert("Failed to cancel request.");
    }
    setSending(false);
  };

  const handlePayment = () => {
    navigate(`/payment/${tenant.email}/${selectedOwner.id}`);
  };

  const renderRequestButtons = () => {
    if (requestStatus === "accepted") {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            className="w-full h-14 flex items-center justify-center gap-3 rounded-xl font-semibold text-lg bg-blue-600 text-white shadow-lg hover:shadow-xl hover:bg-blue-700 active:scale-95 transition-all duration-200 border border-blue-700/20"
            onClick={handlePayment}
          >
            💳 Make Payment
          </button>
          <button
            className="w-full h-14 flex items-center justify-center gap-3 rounded-xl font-semibold text-lg bg-gray-50 text-gray-800 border-2 border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300 active:scale-95 transition-all duration-200"
            onClick={handleCancelRequest}
            disabled={sending}
          >
            ❌ {sending ? "Cancelling..." : "Cancel Request"}
          </button>
        </div>
      );
    } else if (requestStatus === "pending" && requestId) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-14 flex items-center justify-center gap-3 rounded-xl font-semibold text-lg bg-amber-50 text-amber-800 border-2 border-amber-200 shadow-sm">
            <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            Pending Review
          </div>
          <button
            className="w-full h-14 flex items-center justify-center gap-3 rounded-xl font-semibold text-lg bg-gray-50 text-gray-800 border-2 border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300 active:scale-95 transition-all duration-200"
            onClick={handleCancelRequest}
            disabled={sending}
          >
            ❌ {sending ? "Cancelling..." : "Cancel Request"}
          </button>
        </div>
      );
    } else {
      return (
        <button
          className="w-full h-14 flex items-center justify-center gap-3 rounded-xl font-semibold text-lg bg-emerald-600 text-white shadow-lg hover:shadow-xl hover:bg-emerald-700 active:scale-95 transition-all duration-200 border border-emerald-700/20"
          onClick={handleSendRequest}
          disabled={sending}
        >
          📅 {sending ? "Sending..." : "Send Booking Request"}
        </button>
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
        <div className="flex flex-col items-center gap-8 p-12 bg-white rounded-2xl shadow-xl border border-gray-200 max-w-sm w-full mx-4">
          <div className="relative">
            <div className="w-24 h-24 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
          <div className="text-center">
            <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
              🔍 Searching...
            </h3>
            <p className="text-gray-600 text-lg font-medium">
              Finding PGs matching <strong>"{search}"</strong>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentList = tab === "search" ? results : recommendations;
  const isSearchResults = tab === "search";
  const listLoading =
    tab === "recommendations" ? loadingRecommendations : loading;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Search Container with horizontal scroll */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-lg overflow-x-auto mb-8 lg:mb-12">
          {/* Search Header */}
          <div className="p-6 sm:p-8 border-b border-gray-200 bg-gray-50 min-w-[900px]">
            {/* min-w ensures content can overflow horizontally */}
            <div className="flex items-center gap-4">
              <div className="p-3 sm:p-4 w-14 h-14 sm:w-16 sm:h-16 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                <svg
                  className="w-6 h-6 sm:w-7 sm:h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path
                    strokeLinecap="round"
                    strokeWidth="2"
                    d="M21 21l-4.35-4.35"
                  />
                </svg>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                className="flex-1 px-5 sm:px-6 py-4 sm:py-5 text-base sm:text-lg font-semibold border-2 border-gray-200 bg-white rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 focus:outline-none shadow-sm hover:shadow-md transition-all duration-200 placeholder-gray-500 text-gray-900"
                placeholder="🔍 Search PG name, address, owner name, phone, city, landmark... (Press Enter)"
                value={search}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                spellCheck={false}
                autoComplete="off"
              />
              {search.trim().length >= 2 && results.length > 0 && (
                <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                  <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-emerald-700 hidden sm:inline">
                    {results.length} found
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex border-b border-gray-200 bg-gray-50 min-w-[900px]">
            <button
              className={`flex-1 py-4 px-6 font-semibold text-center transition-all duration-200 border-b-2 ${
                tab === "recommendations"
                  ? "border-blue-600 text-blue-700 bg-blue-50 shadow-sm"
                  : "border-transparent text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              }`}
              onClick={() => setTab("recommendations")}
            >
              ⭐ Recommendations
              <div className="text-xs mt-1 opacity-75 text-gray-500">
                {recommendations.length} PGs
              </div>
            </button>
            <button
              className={`flex-1 py-4 px-6 font-semibold text-center transition-all duration-200 border-b-2 ${
                tab === "search" && showResults
                  ? "border-emerald-600 text-emerald-700 bg-emerald-50 shadow-sm"
                  : "border-transparent text-gray-700 hover:text-gray-900 hover:bg-gray-100"
              }`}
              onClick={() => {
                if (showResults) setTab("search");
              }}
            >
              🔍 Search Results
              <div className="text-xs mt-1 opacity-75 text-gray-500">
                {results.length} matches
              </div>
            </button>
          </div>

          {/* Results List */}
          {!listLoading && currentList.length > 0 && (
            <ul className="max-h-[500px] sm:max-h-[600px] overflow-y-auto divide-y divide-gray-100 min-w-[900px]">
              {currentList.map((pg) => (
                <li
                  key={pg.id}
                  className="p-6 sm:p-7 hover:bg-gray-50 cursor-pointer transition-all duration-200 group border-b border-gray-100 last:border-b-0"
                  onClick={() => handleSelectPG(pg)}
                >
                  <div className="flex items-start gap-4 sm:gap-6 lg:gap-8">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-xl bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center text-white font-bold text-2xl sm:text-3xl lg:text-4xl flex-shrink-0 shadow-lg group-hover:shadow-xl transition-all duration-300">
                      {pg.pgName?.charAt(0)?.toUpperCase() || "P"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-3 sm:mb-4 leading-tight truncate group-hover:text-blue-700 transition-colors">
                        {isSearchResults
                          ? highlightMatch(pg.pgName || "PG", search)
                          : pg.pgName || "PG"}
                      </h3>
                      <p className="text-gray-700 mb-4 sm:mb-6 text-base sm:text-lg lg:text-xl leading-relaxed line-clamp-2 sm:line-clamp-3">
                        {isSearchResults
                          ? highlightMatch(pg.pgAddress || "", search)
                          : pg.pgAddress || ""}
                      </p>

                      {(pg.ownerName || pg.ownerEmail || pg.phone) && (
                        <div className="text-sm sm:text-base text-gray-600 mb-4 space-y-2 p-3 bg-gray-50 rounded-xl">
                          {pg.ownerName && (
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">👤</span>
                              <span className="font-medium text-gray-900">
                                {highlightMatch(
                                  pg.ownerName,
                                  isSearchResults ? search : ""
                                )}
                              </span>
                            </div>
                          )}
                          {pg.ownerEmail && (
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">✉️</span>
                              <span className="font-mono text-gray-700">
                                {highlightMatch(
                                  pg.ownerEmail,
                                  isSearchResults ? search : ""
                                )}
                              </span>
                            </div>
                          )}
                          {pg.phone && (
                            <div className="flex items-center gap-2">
                              <span className="text-gray-500">📞</span>
                              <span className="font-mono text-gray-900">
                                {highlightMatch(
                                  pg.phone,
                                  isSearchResults ? search : ""
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {pg.latitude && pg.longitude && (
                        <div className="flex items-center gap-3 text-sm sm:text-base text-gray-700 bg-white border border-gray-200 px-4 sm:px-5 py-3 rounded-xl font-mono font-semibold shadow-sm hover:shadow-md transition-all duration-200 group-hover:scale-[1.02]">
                          <span className="text-gray-500 shrink-0">📍</span>
                          <span className="truncate">
                            {parseFloat(pg.latitude).toFixed(4)},{" "}
                            {parseFloat(pg.longitude).toFixed(4)}
                          </span>
                        </div>
                      )}

                      {tab === "recommendations" && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                            ⭐ Recommended
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-400 group-hover:text-blue-600 ml-auto flex items-center self-stretch transition-all duration-300 group-hover:translate-x-2">
                      →
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* No Results */}
          {!listLoading && currentList.length === 0 && (
            <div className="p-16 sm:p-20 text-center border-t border-gray-200 bg-gray-50 min-w-[900px]">
              <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 mx-auto mb-8 bg-gray-200 rounded-xl flex items-center justify-center shadow-sm">
                <svg
                  className="w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-6 sm:mb-8">
                {tab === "recommendations"
                  ? "No Recommendations"
                  : `No matches for "${search}`}
              </h3>
              <p className="text-gray-600 text-lg sm:text-xl lg:text-2xl max-w-md sm:max-w-lg mx-auto leading-relaxed font-medium">
                {tab === "recommendations"
                  ? "Start your search to discover great PG accommodations!"
                  : "Try PG name, address, owner details, phone, city or landmark"}
              </p>
            </div>
          )}

          {listLoading && (
            <div className="p-20 flex items-center justify-center min-w-[900px]">
              <div className="w-12 h-12 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
          )}
        </div>

        {/* Selected PG Details */}
        {selectedOwner && (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-6 sm:p-8 lg:p-10">
              <ProfileCard ownerId={selectedOwner.id} />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-10 border-t border-gray-200">
                <button
                  className={`w-full h-14 sm:h-16 flex items-center justify-center gap-4 rounded-xl font-semibold text-lg border-2 shadow-lg hover:shadow-xl transition-all duration-200 group ${
                    favourited
                      ? "bg-yellow-50 text-yellow-900 border-yellow-200 hover:bg-yellow-100 hover:border-yellow-300"
                      : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700 hover:border-blue-700"
                  } ${bookmarking ? "opacity-60 cursor-not-allowed" : ""}`}
                  onClick={handleToggleFavourite}
                  disabled={bookmarking}
                >
                  <svg
                    className="w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0 group-hover:scale-110 transition-transform duration-200"
                    fill={favourited ? "currentColor" : "none"}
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
                  <span>{favourited ? "✓ Saved" : "Save PG"}</span>
                </button>
                <div>{renderRequestButtons()}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPGNavBar;
