import React, { useEffect, useState, useRef } from "react";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import { db } from "../../firebase";
import {
  uploadImageToCloudinary,
  uploadMultipleImagesToCloudinary,
} from "../../utils/uploadToCloudinary";

const GEOAPIFY_API_KEY = "b7024671a4e14491945102b87540845e";
const userType = "owner";

const fetchSuggestions = async (query) => {
  if (!query) return [];
  const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(
    query
  )}&limit=7&apiKey=${GEOAPIFY_API_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.features || [];
};

function ChangeMapView({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.setView(coords, 16);
  }, [coords, map]);
  return null;
}

const EditProfile = ({ ownerId, onSaved }) => {
  const mapRef = useRef(null);

  const [owner, setOwner] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [position, setPosition] = useState([22.5726, 88.3639]); // default
  const [search, setSearch] = useState("");

  const [showLocationModal, setShowLocationModal] = useState(false);
  const [tempPosition, setTempPosition] = useState([22.5726, 88.3639]);
  const [tempAddress, setTempAddress] = useState("");
  const [tempSuggestions, setTempSuggestions] = useState([]);

  const [idPhotoFile, setIdPhotoFile] = useState(null);
  const [idPhotoPreview, setIdPhotoPreview] = useState(null);

  const [pgPhotoFiles, setPgPhotoFiles] = useState([]);
  const [pgPhotoPreviews, setPgPhotoPreviews] = useState([]);

  // Load existing owner data
  useEffect(() => {
    if (!ownerId) return;

    async function fetchOwner() {
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, "owners", ownerId));
        if (snap.exists()) {
          const data = snap.data();
          setOwner(data);
          setForm(data);

          if (data.location?.latitude && data.location?.longitude) {
            const lat = Number(data.location.latitude);
            const lng = Number(data.location.longitude);
            setPosition([lat, lng]);
            setTempPosition([lat, lng]);
          }

          setSearch(data.pgAddress ?? "");
          setTempAddress(data.pgAddress ?? "");
          setIdPhotoPreview(data.idPhotoURL ?? null);
          setPgPhotoPreviews(data.pgPhotoURLs ?? []);
        } else {
          setOwner(null);
        }
      } catch {
        setOwner(null);
      }
      setLoading(false);
    }

    fetchOwner();
  }, [ownerId]);

  // Generic input handler
  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Dedicated handler for address text field
  const handleAddressChange = (e) => {
    const value = e.target.value;
    setForm((prev) => ({
      ...prev,
      pgAddress: value,
    }));
    setSearch(value);
  };

  // ID photo selection + preview
  const handleIdPhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setIdPhotoFile(file);
      setIdPhotoPreview(URL.createObjectURL(file));
    }
  };

  // PG photos selection + previews
  const handlePgPhotosChange = (e) => {
    if (e.target.files.length) {
      const files = Array.from(e.target.files);
      setPgPhotoFiles(files);
      setPgPhotoPreviews(files.map((f) => URL.createObjectURL(f)));
    }
  };

  // Location modal handlers
  const handleModalSearchChange = async (e) => {
    const val = e.target.value;
    setTempAddress(val);
    if (val.length > 2) {
      const res = await fetchSuggestions(val);
      setTempSuggestions(res);
    } else {
      setTempSuggestions([]);
    }
  };

  const handleModalSuggestionClick = (place) => {
    const lat = place.properties.lat;
    const lon = place.properties.lon;
    setTempPosition([lat, lon]);
    setTempAddress(place.properties.formatted);
    setTempSuggestions([]);
  };

  const handleMarkerDragEnd = (e) => {
    const { lat, lng } = e.target.getLatLng();
    setTempPosition([lat, lng]);
  };

  const handleMapClick = (e) => {
    const { lat, lng } = e.latlng;
    setTempPosition([lat, lng]);
  };

  const saveLocationFromModal = async () => {
    setPosition(tempPosition);
    const updatedLocation = {
      latitude: tempPosition[0],
      longitude: tempPosition[1],
    };

    const updatedForm = {
      ...form,
      location: updatedLocation,
      pgAddress: tempAddress,
    };

    setForm(updatedForm);
    setSearch(tempAddress);

    setSaving(true);
    try {
      await updateDoc(doc(db, "owners", ownerId), {
        ...updatedForm,
        updatedAt: serverTimestamp(),
      });
      alert("Location updated successfully!");
    } catch (err) {
      alert("Failed to update location. Try again.");
      console.error(err);
    }
    setSaving(false);
    setShowLocationModal(false);
  };

  // Save entire profile
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updatedData = { ...form };
      const userEmail = form.email || ownerId;

      // ID photo
      if (idPhotoFile) {
        const uploadedIdPhotoURL = await uploadImageToCloudinary(
          idPhotoFile,
          userType,
          userEmail,
          "id-photo"
        );
        if (!uploadedIdPhotoURL) {
          alert("Failed to upload ID photo");
          setSaving(false);
          return;
        }
        updatedData.idPhotoURL = uploadedIdPhotoURL;
      } else if (owner?.idPhotoURL) {
        updatedData.idPhotoURL = owner.idPhotoURL;
      }

      // PG photos
      if (pgPhotoFiles.length > 0) {
        const uploadedPgPhotoURLs = await uploadMultipleImagesToCloudinary(
          pgPhotoFiles,
          userType,
          userEmail,
          "pg-photo"
        );
        if (uploadedPgPhotoURLs.length === 0) {
          alert("Failed to upload PG photos");
          setSaving(false);
          return;
        }
        updatedData.pgPhotoURLs = uploadedPgPhotoURLs;
      } else if (owner?.pgPhotoURLs) {
        updatedData.pgPhotoURLs = owner.pgPhotoURLs;
      }

      // Firestore update
      await updateDoc(doc(db, "owners", ownerId), {
        ...updatedData,
        updatedAt: serverTimestamp(),
      });

      setOwner(updatedData);
      setForm(updatedData);
      setIdPhotoFile(null);
      setPgPhotoFiles([]);
      alert("Profile updated successfully!");
      if (onSaved) onSaved();
    } catch (err) {
      alert("Failed to save changes. Please try again.");
      console.error(err);
    }

    setSaving(false);
  };

  if (loading)
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-700">
        Loading profile…
      </div>
    );

  if (!owner)
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-red-500">
        Owner not found.
      </div>
    );

  return (
    <>
      <form
        onSubmit={handleSave}
        className="min-h-screen bg-gray-50 dark:bg-gray-900 py-10 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-5xl mx-auto space-y-8">
          {/* HEADER */}
          <div className="w-full bg-white dark:bg-gray-900 rounded-2xl shadow-md border border-gray-200 dark:border-gray-700 p-8">
            <div className="flex flex-col sm:flex-row items-start gap-6">
              <div className="flex-shrink-0">
                {idPhotoPreview || owner.idPhotoURL ? (
                  <img
                    src={idPhotoPreview || owner.idPhotoURL}
                    alt="Owner"
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-gray-100 dark:border-gray-700 shadow-md bg-gray-200"
                  />
                ) : (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-3xl font-bold text-gray-400 shadow-md">
                    ?
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900 dark:text-white truncate">
                  {form.fullName || "Owner name"}
                </h2>
                <p className="mt-1 text-lg font-medium text-gray-700 dark:text-gray-300 truncate">
                  {form.pgName || "PG name"}
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 truncate">
                  {form.pgAddress || "Address not set"}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border bg-gray-50 text-gray-700 border-gray-200">
                    Owner account
                  </span>
                  {form.verified && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-800 border-emerald-200">
                      Verified
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <label className="text-xs sm:text-sm font-medium text-gray-700">
                    Avatar / ID photo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleIdPhotoChange}
                    className="text-xs sm:text-sm text-gray-600"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* MAIN GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* LEFT – form */}
            <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 px-5 sm:px-6 md:px-8 py-6 sm:py-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    label: "Full name",
                    name: "fullName",
                    type: "text",
                    required: true,
                  },
                  { label: "PG name", name: "pgName", type: "text" },
                  {
                    label: "Phone",
                    name: "phone",
                    type: "text",
                    required: true,
                  },
                  { label: "Email", name: "email", type: "email" },
                  { label: "Rent (₹)", name: "rent", type: "number" },
                  { label: "Total rooms", name: "totalRooms", type: "number" },
                  { label: "Status", name: "status", type: "text" },
                  { label: "Role", name: "role", type: "text" },
                  { label: "ID type", name: "governmentIdType", type: "text" },
                  {
                    label: "ID number",
                    name: "governmentIdNumber",
                    type: "text",
                  },
                  { label: "Password", name: "password", type: "password" },
                ].map(({ label, name, type, required }) => (
                  <div key={name} className="flex flex-col">
                    <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                      {label}
                    </label>
                    <input
                      type={type}
                      name={name}
                      value={form[name] || ""}
                      onChange={handleChange}
                      required={required}
                      className="w-full border-b border-gray-300 bg-transparent px-0 py-1 text-base sm:text-lg text-gray-900 dark:text-white focus:outline-none focus:border-gray-900"
                    />
                  </div>
                ))}

                {/* PG address AFTER password */}
                <div className="flex flex-col md:col-span-2">
                  <label className="text-xs sm:text-sm text-gray-500 font-semibold mb-1">
                    PG address
                  </label>
                  <input
                    type="text"
                    name="pgAddress"
                    value={form.pgAddress || ""}
                    onChange={handleAddressChange}
                    className="w-full border-b border-gray-300 bg-transparent px-0 py-1 text-base sm:text-lg text-gray-900 dark:text-white focus:outline-none focus:border-gray-900"
                    placeholder="Sursagar Lake, Vadodara"
                  />
                </div>

                <div className="flex items-center gap-2 md:col-span-2 mt-2">
                  <input
                    type="checkbox"
                    id="verified"
                    name="verified"
                    checked={!!form.verified}
                    onChange={handleChange}
                    className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                  />
                  <label
                    htmlFor="verified"
                    className="text-sm font-medium text-gray-700 dark:text-gray-200"
                  >
                    Verified owner
                  </label>
                </div>
              </div>

              {/* PG photos */}
              <div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  PG photos
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                  {(pgPhotoPreviews.length > 0
                    ? pgPhotoPreviews
                    : form.pgPhotoURLs || []
                  ).map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`PG ${i + 1}`}
                      className="h-28 w-full rounded-md object-cover border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 shadow-sm"
                    />
                  ))}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePgPhotosChange}
                  className="block w-full text-xs sm:text-sm text-gray-600"
                />
              </div>

              {/* Save button */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row gap-3 justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto bg-gray-900 hover:bg-black disabled:bg-gray-500 text-white px-6 py-2.5 rounded-lg text-sm sm:text-base font-semibold shadow-md transition-colors"
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>

            {/* RIGHT – location summary + meta */}
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  PG address / location
                </h3>
                <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-4">
                  <p className="text-sm text-gray-800 dark:text-gray-100 mb-1 break-words">
                    {form.pgAddress || "No location selected"}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Lat: {position[0].toFixed(6)} · Lng:{" "}
                    {position[1].toFixed(6)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLocationModal(true)}
                  className="mt-4 w-full bg-gray-900 hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                >
                  Change location on map
                </button>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 text-xs text-gray-600 dark:text-gray-300 space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold">Created at</span>
                  <span>
                    {owner.createdAt?.seconds
                      ? new Date(
                          owner.createdAt.seconds * 1000
                        ).toLocaleString()
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Last updated</span>
                  <span>
                    {owner.updatedAt?.seconds
                      ? new Date(
                          owner.updatedAt.seconds * 1000
                        ).toLocaleString()
                      : "N/A"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* LOCATION MODAL */}
      {showLocationModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col">
          <div className="p-4 bg-white flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search location…"
              value={tempAddress}
              onChange={handleModalSearchChange}
              className="flex-grow rounded border border-gray-300 px-3 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900"
              autoFocus
            />
            <button
              onClick={saveLocationFromModal}
              disabled={saving}
              className="bg-gray-900 text-white px-4 py-2 rounded text-sm font-medium disabled:opacity-50"
            >
              Save location
            </button>
            <button
              onClick={() => setShowLocationModal(false)}
              className="bg-white text-gray-800 border border-gray-300 px-4 py-2 rounded text-sm font-medium"
            >
              Cancel
            </button>
          </div>

          {tempSuggestions.length > 0 && (
            <ul className="bg-white max-h-44 overflow-auto border-t border-gray-200">
              {tempSuggestions.map((place) => (
                <li
                  key={place.properties.place_id}
                  className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 border-b border-gray-200"
                  onClick={() => handleModalSuggestionClick(place)}
                >
                  {place.properties.formatted}
                </li>
              ))}
            </ul>
          )}

          <div className="flex-1">
            <MapContainer
              center={tempPosition}
              zoom={16}
              style={{ height: "100%", width: "100%" }}
              onClick={handleMapClick}
              whenCreated={(m) => (mapRef.current = m)}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Marker
                position={tempPosition}
                draggable
                eventHandlers={{ dragend: handleMarkerDragEnd }}
              />
              <ChangeMapView coords={tempPosition} />
            </MapContainer>
          </div>
        </div>
      )}
    </>
  );
};

export default EditProfile;
