import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import { useState, useRef } from "react";

const GEOAPIFY_API_KEY = "b7024671a4e14491945102b87540845e";

const fetchSuggestions = async (query) => {
  if (!query) return [];
  const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(
    query
  )}&limit=7&apiKey=${GEOAPIFY_API_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.features || [];
};

const UploadLocation = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [position, setPosition] = useState([22.5726, 88.3639]); // map + marker center
  const [address, setAddress] = useState("");
  const [selectedCoords, setSelectedCoords] = useState({
    latitude: null,
    longitude: null,
  });
  const mapRef = useRef(null); // will hold Leaflet map instance

  // Fetch suggestions as the user types
  const handleInputChange = async (e) => {
    const val = e.target.value;
    setSearch(val);
    if (val.length > 2) {
      const results = await fetchSuggestions(val);
      setSuggestions(results);
    } else {
      setSuggestions([]);
    }
  };

  // Clicking a suggestion: move marker, update fields, move map
  const handleSuggestionClick = (place) => {
    const lat = place.properties.lat;
    const lon = place.properties.lon;

    // update React state
    setPosition([lat, lon]);
    setSelectedCoords({ latitude: lat, longitude: lon });
    setAddress(place.properties.formatted);
    setSearch(place.properties.formatted);
    setSuggestions([]);

    // move Leaflet map smoothly to the new position
    if (mapRef.current) {
      mapRef.current.setView([lat, lon], 16); // or mapRef.current.flyTo([lat, lon], 16);
    }
  };

  // Search button: use first suggestion (if any)
  const handleSearchClick = async () => {
    if (!search.trim()) {
      alert("Please enter location to search");
      return;
    }

    let finalSuggestions = suggestions;
    if (!finalSuggestions.length) {
      finalSuggestions = await fetchSuggestions(search);
      setSuggestions(finalSuggestions);
    }
    if (finalSuggestions.length > 0) {
      handleSuggestionClick(finalSuggestions[0]);
    } else {
      alert("Location not found, please try a different query.");
    }
  };

  const handleMarkerDragEnd = (e) => {
    const lat = e.target.getLatLng().lat;
    const lon = e.target.getLatLng().lng;
    setPosition([lat, lon]);
    setSelectedCoords({ latitude: lat, longitude: lon });
    setAddress("");
    setSearch("");
  };

  const handleMapClick = (e) => {
    const lat = e.latlng.lat;
    const lon = e.latlng.lng;
    setPosition([lat, lon]);
    setSelectedCoords({ latitude: lat, longitude: lon });
    setAddress("");
    setSearch("");
  };

  const handleConfirm = () => {
    if (!selectedCoords.latitude || !selectedCoords.longitude) {
      alert("Please select a location on the map.");
      return;
    }
    sessionStorage.setItem(
      "registered_pg_location",
      JSON.stringify(selectedCoords)
    );
    navigate("/owner-register");
  };

  return (
    <div style={{ height: "100vh", width: "100vw", position: "relative" }}>
      {/* Search Input + Suggestions + Search Button */}
      <div
        style={{
          position: "absolute",
          top: 10,
          left: "50%",
          transform: "translateX(-50%)",
          width: "90%",
          maxWidth: 600,
          zIndex: 1000,
          backgroundColor: "white",
          borderRadius: 8,
          boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          padding: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            position: "relative",
          }}
        >
          <input
            type="text"
            placeholder="Enter area, landmark, city..."
            value={search}
            onChange={handleInputChange}
            style={{
              flexGrow: 1,
              padding: "10px 15px",
              borderRadius: 8,
              border: "1px solid #ccc",
              fontSize: 16,
              outline: "none",
            }}
            autoComplete="off"
          />
          <button
            onClick={handleSearchClick}
            style={{
              padding: "10px 18px",
              backgroundColor: "#22c55e",
              color: "white",
              fontSize: 16,
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            Search
          </button>
        </div>
        {/* Suggestions dropdown */}
        {suggestions.length > 0 && (
          <ul
            style={{
              position: "absolute",
              top: 53,
              left: 0,
              width: "100%",
              background: "white",
              border: "1px solid #eee",
              borderBottomLeftRadius: 8,
              borderBottomRightRadius: 8,
              boxShadow: "0 4px 12px rgba(0,0,0,0.13)",
              margin: 0,
              padding: 0,
              maxHeight: 240,
              overflowY: "auto",
              listStyle: "none",
              zIndex: 2000,
            }}
          >
            {suggestions.map((place) => (
              <li
                key={place.properties.place_id}
                onClick={() => handleSuggestionClick(place)}
                style={{
                  padding: "10px 15px",
                  cursor: "pointer",
                  borderBottom: "1px solid #f0f0f0",
                }}
                onMouseDown={(e) => e.preventDefault()}
              >
                {place.properties.formatted}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Map Container */}
      <MapContainer
        center={position}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
        whenCreated={(mapInstance) => {
          mapRef.current = mapInstance; // save map instance
          mapInstance.on("click", handleMapClick);
        }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker
          position={position}
          draggable={true}
          eventHandlers={{
            dragend: handleMarkerDragEnd,
          }}
        />
      </MapContainer>

      {/* Address/Coordinates display */}
      <div
        style={{
          position: "absolute",
          bottom: 80,
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "rgba(255,255,255,0.9)",
          padding: "8px 16px",
          borderRadius: 8,
          boxShadow: "0 0 12px rgba(0,0,0,0.15)",
          fontSize: 14,
          color: "#222",
          maxWidth: 600,
          width: "90%",
          textAlign: "center",
          zIndex: 1000,
        }}
      >
        {address
          ? address
          : `Latitude: ${position[0].toFixed(
              6
            )}, Longitude: ${position[1].toFixed(6)}`}
      </div>

      {/* Confirm Button fixed at bottom */}
      <div
        style={{
          position: "absolute",
          bottom: 20,
          left: "50%",
          transform: "translateX(-50%)",
          width: "90%",
          maxWidth: 600,
          zIndex: 1000,
        }}
      >
        <button
          onClick={handleConfirm}
          style={{
            width: "100%",
            padding: 14,
            backgroundColor: "#22c55e",
            color: "white",
            fontSize: 18,
            fontWeight: "bold",
            borderRadius: 8,
            border: "none",
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(34, 197, 94, 0.6)",
          }}
        >
          Confirm Location
        </button>
      </div>
    </div>
  );
};

export default UploadLocation;
