import { MapContainer, TileLayer, Marker } from "react-leaflet";
import { useState, useRef } from "react";

const GEOAPIFY_API_KEY = "b7024671a4e14491945102b87540845e";

const fetchSuggestions = async (query) => {
  if (!query) return [];
  const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(
    query
  )}&limit=8&apiKey=${GEOAPIFY_API_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.features || [];
};

const LocationPicker = ({ onLocationSelect }) => {
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [position, setPosition] = useState([22.5726, 88.3639]);
  const [addressLabel, setAddressLabel] = useState("");
  const mapRef = useRef();

  const handleInput = async (e) => {
    const value = e.target.value;
    setSearch(value);
    if (value.length > 2) {
      const sugg = await fetchSuggestions(value);
      setSuggestions(sugg);
    } else {
      setSuggestions([]);
    }
  };

  const handleSuggestionClick = (place) => {
    const lat = place.properties.lat;
    const lon = place.properties.lon;
    setPosition([lat, lon]);
    setAddressLabel(place.properties.formatted);
    setSuggestions([]);
    setSearch(place.properties.formatted);
    if (onLocationSelect) onLocationSelect({ latitude: lat, longitude: lon });
    mapRef.current?.setView([lat, lon], 16);
  };

  return (
    <div className="mb-5 w-full">
      <label className="block text-xl font-semibold text-gray-800 mb-3 text-center">
        Select PG Location
      </label>
      <p className="text-sm mb-3 text-gray-500 text-center">
        Search and select from suggestions for accurate placement.
      </p>
      <div className="relative w-full mb-4">
        <input
          type="text"
          placeholder="Type address, area, or landmark..."
          value={search}
          onChange={handleInput}
          className="w-full px-4 py-3 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-400 font-medium shadow"
        />
        {suggestions.length > 0 && (
          <ul className="absolute z-40 w-full bg-white border border-green-200 rounded shadow mt-1 max-h-72 overflow-y-auto">
            {suggestions.map((place) => (
              <li
                className="px-4 py-3 hover:bg-green-50 cursor-pointer transition"
                key={place.properties.place_id}
                onClick={() => handleSuggestionClick(place)}
              >
                {place.properties.formatted}
              </li>
            ))}
          </ul>
        )}
      </div>
      <MapContainer
        center={position}
        zoom={16}
        whenCreated={(mapInstance) => (mapRef.current = mapInstance)}
        style={{
          height: 300,
          width: "100%",
          borderRadius: 12,
          boxShadow: "0 0 16px rgba(0,0,0,0.09)",
        }}
        scrollWheelZoom={false}
        className="mt-3"
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={position} />
      </MapContainer>
      <div className="mt-2 text-sm text-gray-800 text-center">
        {addressLabel
          ? addressLabel
          : `Latitude: ${position[0]}, Longitude: ${position[1]}`}
      </div>
    </div>
  );
};

export default LocationPicker;
