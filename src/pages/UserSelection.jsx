import { useNavigate } from "react-router-dom";

const UserSelection = () => {
  const navigate = useNavigate();

  const userTypes = [
    {
      id: "admin",
      title: "Admin",
      description: "Manage the entire platform, users, and PG listings",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
          <path
            d="M12 2L2 7V11C2 16.55 6.84 21.74 12 23C17.16 21.74 22 16.55 22 11V7L12 2ZM10 17L5 12L6.41 10.59L10 14.17L17.59 6.58L19 8L10 17Z"
            fill="currentColor"
          />
        </svg>
      ),
      route: "/admin",
    },
    {
      id: "owner",
      title: "PG Owner",
      description: "List and manage your PG accommodations",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
          <path
            d="M12 3L2 9V11.5L12 17.5L22 11.5V9L12 3ZM12 15.47L4.5 11L12 6.53L19.5 11L12 15.47ZM12 19.5L4.5 15V12.97L12 17.47L19.5 12.97V15L12 19.5Z"
            fill="currentColor"
          />
        </svg>
      ),
      route: "/owner",
    },
    {
      id: "tenant",
      title: "Tenant",
      description: "Find and book your ideal PG accommodation",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
          <path
            d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 5C13.66 5 15 6.34 15 8C15 9.66 13.66 11 12 11C10.34 11 9 9.66 9 8C9 6.34 10.34 5 12 5ZM12 19.2C9.5 19.2 7.29 17.92 6 15.98C6.03 13.99 10 12.9 12 12.9C13.99 12.9 17.97 13.99 18 15.98C16.71 17.92 14.5 19.2 12 19.2Z"
            fill="currentColor"
          />
        </svg>
      ),
      route: "/tenant",
    },
  ];

  return (
    <div
      className="relative min-h-screen flex flex-col items-center justify-center py-6 sm:py-8 md:py-12 px-4 sm:px-6 lg:px-8 overflow-hidden bg-gray-50"
      style={{
        backgroundImage: "url('/src/assets/image.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* diagonal overlays */}
      <div className="absolute inset-0 pointer-events-none -z-10">
        <div
          className="absolute top-0 left-0 w-full h-[38vh] bg-gray-800/90"
          style={{
            clipPath: "polygon(0 0, 100% 0, 100% 40%, 0 100%)",
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-full h-[24vh] bg-gray-100/90"
          style={{
            clipPath: "polygon(0 40%, 100% 0, 100% 100%, 0 100%)",
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-full h-[9vh] bg-gray-200/80"
          style={{
            clipPath: "polygon(0 70%, 100% 0, 100% 100%, 0 100%)",
            opacity: 0.6,
          }}
        />
      </div>

      {/* subscription button */}
      <button
        onClick={() => navigate("/subscription")}
        className="
          absolute top-6 right-6 bg-gray-800 text-gray-50 px-5 py-2 rounded-xl shadow-md
          hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-600 focus:ring-offset-2
          transition-colors duration-300 font-medium text-sm
        "
        aria-label="Subscription Page"
      >
        Subscription Page
      </button>

      {/* centered content container */}
      <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
        {/* heading */}
        <div className="text-center mb-8 sm:mb-10 md:mb-12 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-900 mb-2 sm:mb-3 leading-tight tracking-tight">
            Welcome to <span className="text-gray-700">PG Finder</span>
          </h1>
          <p className="text-sm sm:text-base md:text-lg lg:text-xl text-gray-600 font-medium leading-relaxed">
            Select your role to get started
          </p>
        </div>

        {/* outer scroll container */}
        <div className="w-full overflow-x-auto pb-4">
          {/* inner row – centered, one line */}
          <div
            className="
              flex flex-nowrap
              gap-4 sm:gap-6 md:gap-8 lg:gap-10
              justify-center
              items-stretch
              min-w-max
            "
          >
            {userTypes.map((user) => (
              <div
                key={user.id}
                onClick={() => navigate(user.route)}
                className="
                  flex flex-col items-center text-center bg-white rounded-2xl
                  p-6 sm:p-8 md:p-10
                  shadow-md hover:shadow-xl transition-shadow duration-300
                  cursor-pointer hover:scale-105 border border-gray-200
                  w-[260px] sm:w-[280px] md:w-[300px]
                  flex-shrink-0
                  focus:outline-none focus:ring-4 focus:ring-gray-300
                "
                tabIndex={0}
                role="button"
                onKeyDown={(e) => {
                  if (e.key === "Enter") navigate(user.route);
                }}
              >
                {/* icon */}
                <div
                  className="
                    w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24
                    mb-4 sm:mb-6 bg-gray-200 rounded-full flex items-center justify-center
                    text-gray-700 transition-colors duration-300
                  "
                >
                  <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16">
                    {user.icon}
                  </div>
                </div>

                {/* title */}
                <h3 className="text-lg sm:text-xl md:text-2xl font-semibold text-gray-900 mb-2 sm:mb-3">
                  {user.title}
                </h3>

                {/* description */}
                <p className="text-xs sm:text-sm md:text-base text-gray-600 mb-5 min-h-[44px] sm:min-h-[48px]">
                  {user.description}
                </p>

                {/* button */}
                <button
                  className="
                    w-full bg-gray-800 text-gray-50 py-2 sm:py-3 md:py-3.5
                    text-sm sm:text-base md:text-lg
                    rounded-lg font-semibold hover:bg-gray-900
                    focus:outline-none focus:ring-2 focus:ring-gray-600 focus:ring-offset-1
                    transition-colors duration-300
                  "
                  aria-label={`Get started as ${user.title}`}
                >
                  Get Started
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserSelection;
