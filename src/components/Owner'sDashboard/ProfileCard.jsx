import React, { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import { db } from "../../firebase";
import "leaflet/dist/leaflet.css";

const readableDate = (value) => {
  if (!value) return "N/A";
  if (typeof value === "object" && value.seconds)
    return new Date(value.seconds * 1000).toLocaleString();
  return String(value);
};

const ProfileCard = ({ ownerId }) => {
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lat, setLat] = useState(22.5726);
  const [lng, setLng] = useState(88.3639);
  const [userLat, setUserLat] = useState(null);
  const [userLng, setUserLng] = useState(null);
  const [fullScreenPhotoIndex, setFullScreenPhotoIndex] = useState(null);
  const [showFullScreenMap, setShowFullScreenMap] = useState(false);
  const [showIdFullScreen, setShowIdFullScreen] = useState(false);

  useEffect(() => {
    if (!ownerId) {
      setLoading(false);
      setOwner(null);
      return;
    }

    const fetchOwner = async () => {
      setLoading(true);
      try {
        const docSnap = await getDoc(doc(db, "owners", ownerId));
        if (docSnap.exists()) {
          const ownerData = { id: docSnap.id, ...docSnap.data() };
          setOwner(ownerData);
          if (
            ownerData.location &&
            ownerData.location.latitude &&
            ownerData.location.longitude
          ) {
            setLat(Number(ownerData.location.latitude));
            setLng(Number(ownerData.location.longitude));
          }
        } else {
          setOwner(null);
        }
      } catch {
        setOwner(null);
      }
      setLoading(false);
    };

    fetchOwner();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLat(position.coords.latitude);
          setUserLng(position.coords.longitude);
        },
        () => {}
      );
    }
  }, [ownerId]);

  if (loading)
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6 text-center">
          <div className="w-12 h-12 border-4 border-slate-200 dark:border-slate-600 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Loading Profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Fetching owner details
          </p>
        </div>
      </div>
    );

  if (!owner)
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6 text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center">
            <svg
              className="w-8 h-8 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Profile Not Found
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            The requested owner profile does not exist.
          </p>
        </div>
      </div>
    );

  const maskedPassword =
    owner.password && typeof owner.password === "string"
      ? "•".repeat(8)
      : "••••••••";

  const openDirections = () => {
    if (userLat !== null && userLng !== null) {
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${lat},${lng}&travelmode=driving`;
      window.open(directionsUrl, "_blank");
    } else {
      alert("Could not get your location to open directions.");
    }
  };

  // Fullscreen PG photo
  if (
    fullScreenPhotoIndex !== null &&
    owner.pgPhotoURLs &&
    owner.pgPhotoURLs[fullScreenPhotoIndex]
  ) {
    return (
      <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
        <div className="relative w-full h-full max-w-4xl max-h-[90vh] flex items-center justify-center">
          <button
            onClick={() => setFullScreenPhotoIndex(null)}
            className="absolute top-6 right-6 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 rounded-lg flex items-center justify-center shadow-xl transition-all duration-200 hover:scale-105"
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
          </button>
          <img
            src={owner.pgPhotoURLs[fullScreenPhotoIndex]}
            alt={`PG ${fullScreenPhotoIndex + 1}`}
            className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
          />
        </div>
      </div>
    );
  }

  // Fullscreen ID photo
  if (showIdFullScreen && owner.idPhotoURL) {
    return (
      <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
        <div className="relative w-full h-full max-w-2xl max-h-[90vh] flex items-center justify-center">
          <button
            onClick={() => setShowIdFullScreen(false)}
            className="absolute top-6 right-6 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 rounded-lg flex items-center justify-center shadow-xl transition-all duration-200 hover:scale-105"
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
          </button>
          <img
            src={owner.idPhotoURL}
            alt="Owner ID"
            className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
          />
        </div>
      </div>
    );
  }

  // Fullscreen map
  if (showFullScreenMap) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-slate-900">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Property Location
          </h2>
          <button
            onClick={() => setShowFullScreenMap(false)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg shadow-lg transition-all duration-200"
          >
            Close
          </button>
        </div>
        <MapContainer
          center={[lat, lng]}
          zoom={16}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Marker position={[lat, lng]} />
        </MapContainer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6 lg:space-y-8">
        {/* HEADER */}
        <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6 lg:p-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-6">
            {/* Avatar */}
            <button
              type="button"
              onClick={() => owner.idPhotoURL && setShowIdFullScreen(true)}
              className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-md hover:shadow-lg transition-all duration-200 hover:scale-105"
              title={owner.idPhotoURL ? "View ID" : undefined}
            >
              {owner.idPhotoURL ? (
                <img
                  src={owner.idPhotoURL}
                  alt="Owner"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-500">
                  NA
                </div>
              )}
            </button>

            {/* Text Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white truncate">
                {owner.fullName || "Owner name"}
              </h1>
              <p className="mt-1 text-lg sm:text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2 lg:mb-3">
                {owner.pgName || "PG name"}
              </p>
              {owner.verified && (
                <span className="inline-flex items-center px-3 py-1.5 text-xs sm:text-sm font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 rounded-md border border-emerald-200 dark:border-emerald-800/50">
                  <svg
                    className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Verified Owner
                </span>
              )}
              <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400 line-clamp-2">
                {owner.pgAddress || "Address"}
              </p>
            </div>
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* LEFT: Contact + Photos */}
          <div className="space-y-6 lg:space-y-8">
            {/* Contact + Pricing */}
            <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-6 border-b border-slate-200 dark:border-slate-700 pb-4">
                Contact & Pricing
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Phone
                    </div>
                    <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                      {owner.phone || "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Email
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white break-all">
                      {owner.email || "N/A"}
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Monthly Rent
                    </div>
                    <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white">
                      {owner.rent ? `₹${owner.rent}` : "N/A"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Total Rooms
                    </div>
                    <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      {owner.totalRooms || "N/A"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Photos */}
            <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  PG Photos
                </h3>
                <span className="text-sm sm:text-base font-semibold text-slate-600 dark:text-slate-400">
                  {owner.pgPhotoURLs?.length || 0} photos
                </span>
              </div>
              {owner.pgPhotoURLs && owner.pgPhotoURLs.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {owner.pgPhotoURLs.slice(0, 12).map((url, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setFullScreenPhotoIndex(idx)}
                      className="group relative aspect-square rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 hover:border-blue-400 hover:shadow-lg transition-all duration-300 hover:scale-105"
                    >
                      <img
                        src={url}
                        alt={`PG ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-2">
                        <svg
                          className="w-6 h-6 text-white ml-auto"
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
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="h-48 sm:h-56 flex items-center justify-center rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 text-lg font-semibold text-slate-500 dark:text-slate-400">
                  <svg
                    className="w-12 h-12 mr-3 text-slate-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  No photos uploaded
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Status + Details + Timeline */}
          <div className="space-y-6 lg:space-y-8">
            {/* Status (Availability removed) */}
            <div className="bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-900/20 dark:to-blue-900/20 backdrop-blur-xl rounded-xl shadow-lg border border-emerald-200/50 dark:border-emerald-800/50 p-6 sticky lg:sticky lg:top-6">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-6 border-b-2 border-emerald-200 dark:border-emerald-800 pb-4">
                Status
              </h3>
              <div className="space-y-6">
                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Verification
                  </div>
                  <div
                    className={`mt-3 text-lg sm:text-xl font-bold ${
                      owner.verified
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {owner.verified ? "Verified" : "Pending"}
                  </div>
                </div>
              </div>
            </div>

            {/* Property Details */}
            <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
              <h4 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-6 border-b border-slate-200 dark:border-slate-700 pb-4">
                Property Details
              </h4>
              <dl className="space-y-4 text-sm sm:text-base">
                <div className="flex justify-between items-end py-3 border-b border-slate-200 dark:border-slate-700">
                  <dt className="font-semibold text-slate-500 dark:text-slate-400 uppercase text-xs">
                    ID Type
                  </dt>
                  <dd className="font-mono font-bold text-slate-900 dark:text-white truncate">
                    {owner.governmentIdType || "N/A"}
                  </dd>
                </div>
                <div className="flex justify-between items-end py-3 border-b border-slate-200 dark:border-slate-700">
                  <dt className="font-semibold text-slate-500 dark:text-slate-400 uppercase text-xs">
                    ID Number
                  </dt>
                  <dd className="font-mono font-bold text-slate-900 dark:text-white text-sm bg-slate-50 dark:bg-slate-800/50 px-3 py-2 rounded-md truncate">
                    {owner.governmentIdNumber || "N/A"}
                  </dd>
                </div>
                <div className="flex justify-between items-end py-3">
                  <dt className="font-semibold text-slate-500 dark:text-slate-400 uppercase text-xs">
                    Role
                  </dt>
                  <dd className="font-bold text-slate-900 dark:text-white text-lg sm:text-xl">
                    {owner.role || "Owner"}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Timeline */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 backdrop-blur-xl rounded-xl shadow-lg border border-blue-200/50 dark:border-blue-800/50 p-6">
              <h4 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-6 border-b-2 border-blue-200 dark:border-blue-800 pb-4">
                Timeline
              </h4>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 flex-shrink-0 mt-1.5" />
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-slate-500 dark:text-slate-400 block text-xs mb-1">
                      Registered
                    </span>
                    <span className="font-mono text-slate-900 dark:text-white text-sm sm:text-base block truncate">
                      {readableDate(owner.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <span className="w-3 h-3 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-slate-500 dark:text-slate-400 block text-xs mb-1">
                      Last Updated
                    </span>
                    <span className="font-mono text-slate-900 dark:text-white text-sm sm:text-base block truncate">
                      {readableDate(owner.updatedAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LOCATION */}
        <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">
                PG Location
              </h3>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                Click map for fullscreen view or get directions from your
                location
              </p>
            </div>
            <button
              onClick={openDirections}
              className="px-6 py-3 lg:px-8 lg:py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 w-full lg:w-auto flex items-center justify-center"
            >
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Get Directions
            </button>
          </div>
          <div
            className="relative cursor-pointer h-64 sm:h-72 lg:h-80"
            onClick={() => setShowFullScreenMap(true)}
          >
            <MapContainer
              center={[lat, lng]}
              zoom={15}
              style={{ height: "100%", width: "100%" }}
              scrollWheelZoom={false}
              dragging={false}
              attributionControl={false}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Marker position={[lat, lng]} />
            </MapContainer>
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-end justify-center p-4">
              <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-lg text-sm font-semibold text-slate-900 dark:text-white shadow-xl">
                <svg
                  className="w-4 h-4 inline mr-1.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                  />
                </svg>
                Click for Fullscreen
              </div>
            </div>
          </div>
          <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 text-sm sm:text-base text-slate-700 dark:text-slate-300 flex flex-wrap gap-4 font-mono font-semibold">
            <span>🌐 Lat: {lat.toFixed(6)}</span>
            <span>📍 Lng: {lng.toFixed(6)}</span>
          </div>
        </div>

        {/* PASSWORD - Simple professional style */}
        <div className="bg-white dark:bg-slate-800 backdrop-blur-xl rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="text-center">
            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">
              Password
            </div>
            <div className="inline-flex items-center px-4 py-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
              <span className="mr-2 text-slate-500 dark:text-slate-400 text-base">
                🔒
              </span>
              <span className="font-mono text-lg font-bold text-slate-900 dark:text-slate-200 tracking-wider">
                {maskedPassword}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;
