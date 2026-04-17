const PGFinderLogo = ({ size = "md", showText = false }) => {
  const sizes = {
    sm: { container: "w-12 h-12", icon: "w-6 h-6", text: "text-base" }, // improved: responsive text base for sm
    md: { container: "w-16 h-16", icon: "w-8 h-8", text: "text-lg" }, // improved: balanced text size md
    lg: { container: "w-20 h-20", icon: "w-10 h-10", text: "text-xl" }, // improved: larger text lg
    xl: { container: "w-32 h-32", icon: "w-16 h-16", text: "text-3xl" }, // improved: bold, large text xl
  };

  const sizeClass = sizes[size];

  return (
    <div className="flex items-center gap-3">
      {/* Logo Icon */}
      <div
        className={`
          ${sizeClass.container} 
          bg-gradient-to-br from-gray-600 to-gray-800 // updated to professional gray color gradient
          rounded-2xl flex items-center justify-center 
          shadow-md transition-shadow duration-300 hover:shadow-xl // improved: subtle hover shadow
          `}
      >
        <svg
          className={`${sizeClass.icon} text-gray-100 transition-colors duration-300 hover:text-gray-300`} // improved: smooth icon color with hover
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* House/Building Icon */}
          <path
            d="M32 8L12 22V48C12 50.2091 13.7909 52 16 52H28V36H36V52H48C50.2091 52 52 50.2091 52 48V22L32 8Z"
            fill="currentColor"
          />
          {/* Roof Detail */}
          <path d="M32 8V4L56 24V28L32 8Z" fill="currentColor" opacity="0.6" />
          {/* Door */}
          <rect
            x="26"
            y="38"
            width="12"
            height="14"
            rx="2"
            fill="white"
            opacity="0.3"
          />
          {/* Window */}
          <circle cx="20" cy="32" r="3" fill="white" opacity="0.4" />
          <circle cx="44" cy="32" r="3" fill="white" opacity="0.4" />
        </svg>
      </div>

      {/* Logo Text (Optional) */}
      {showText && (
        <div className="flex flex-col">
          <span
            className={`${sizeClass.text} font-semibold text-gray-800 leading-tight`} // improved: gray text and strong weight
          >
            PG Finder
          </span>
          <span className="text-xs text-gray-500">Find Your Stay</span>{" "}
          {/* improved: subtle gray subtitle */}
        </div>
      )}
    </div>
  );
};

export default PGFinderLogo;
