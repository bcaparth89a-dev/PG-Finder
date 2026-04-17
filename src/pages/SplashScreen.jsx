import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const SplashScreen = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/user-selection");
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div
      className="
        fixed inset-0 w-full h-screen 
        bg-gradient-to-br from-white via-lightGray to-white
        flex items-center justify-center z-[9999] overflow-hidden
      "
    >
      {/* Content */}
      <div className="relative z-10 text-center p-4 sm:p-8 md:p-12 lg:p-16">
        {/* Logo with Animation */}
        <div
          className="
            w-24 h-24 sm:w-32 sm:h-32 bg-white
            rounded-2xl flex items-center justify-center mx-auto mb-6
            shadow-xl hover:shadow-2xl
            animate-[logoFloat_3s_ease-in-out_infinite]
            transition-all duration-700
            border border-lightGray/50
          "
        >
          <svg
            className="w-16 h-16 sm:w-20 sm:h-20 text-black"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* House */}
            <path
              d="M32 8L12 22V48C12 50.2091 13.7909 52 16 52H28V36H36V52H48C50.2091 52 52 50.2091 52 48V22L32 8Z"
              fill="currentColor"
            />
            {/* Roof */}
            <path
              d="M32 8V4L56 24V28L32 8Z"
              fill="currentColor"
              opacity="0.8"
            />
            {/* Door */}
            <rect
              x="26"
              y="38"
              width="12"
              height="14"
              rx="2"
              fill="white"
              opacity="0.9"
            />
            {/* Windows */}
            <circle cx="20" cy="30" r="3" fill="white" opacity="0.9" />
            <circle cx="44" cy="30" r="3" fill="white" opacity="0.9" />
            {/* Chimney */}
            <rect
              x="42"
              y="12"
              width="6"
              height="10"
              rx="1"
              fill="currentColor"
              opacity="0.9"
            />
          </svg>
        </div>

        {/* Title */}
        <h1
          className="
            text-4xl sm:text-5xl md:text-6xl lg:text-7xl
            font-black tracking-tight mb-4
            bg-gradient-to-r from-black via-deepGray to-black bg-clip-text text-transparent
            animate-[fadeInUp_0.8s_ease-out_0.2s_backwards]
            drop-shadow-xl
            transition-all duration-700
          "
        >
          PG Finder
        </h1>

        {/* Tagline */}
        <p
          className="
            text-medGray text-lg sm:text-xl md:text-2xl lg:text-3xl
            font-semibold tracking-wide mb-8 max-w-md mx-auto
            animate-[fadeInUp_1s_ease-out_0.4s_backwards]
            leading-relaxed
          "
        >
          Find Your Perfect Stay
        </p>

        {/* Loading Dots */}
        <div className="flex gap-4 mt-16 justify-center">
          <span
            className="
              w-4 h-4 sm:w-5 sm:h-5 bg-lightGray rounded-full
              animate-[bounce_1.4s_infinite_ease-in-out_both]
              shadow-lg hover:shadow-xl hover:bg-black transition-all duration-200
              focus:ring-4 focus:ring-lightGray/50 focus:outline-none
              [animation-delay:-0.32s]
            "
            tabIndex={0}
          />
          <span
            className="
              w-4 h-4 sm:w-5 sm:h-5 bg-lightGray rounded-full
              animate-[bounce_1.4s_infinite_ease-in-out_both]
              shadow-lg hover:shadow-xl hover:bg-black transition-all duration-200
              focus:ring-4 focus:ring-lightGray/50 focus:outline-none
              [animation-delay:-0.16s]
            "
            tabIndex={0}
          />
          <span
            className="
              w-4 h-4 sm:w-5 sm:h-5 bg-lightGray rounded-full
              animate-[bounce_1.4s_infinite_ease-in-out_both]
              shadow-lg hover:shadow-xl hover:bg-black transition-all duration-200
              focus:ring-4 focus:ring-lightGray/50 focus:outline-none
            "
            tabIndex={0}
          />
        </div>
      </div>

      {/* Animated Background Circles */}
      <div className="absolute w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute w-[200px] h-[200px] sm:w-[350px] sm:h-[350px] rounded-full bg-lightGray/20 top-[10%] -left-[15%] animate-[float_25s_infinite_ease-in-out]" />
        <div className="absolute w-[300px] h-[300px] sm:w-[450px] sm:h-[450px] rounded-full bg-lightGray/30 -bottom-[20%] -right-[20%] animate-[float_25s_infinite_ease-in-out] [animation-delay:-10s]" />
        <div className="absolute w-[180px] h-[180px] sm:w-[300px] sm:h-[300px] rounded-full bg-lightGray/25 top-1/2 right-[5%] animate-[float_25s_infinite_ease-in-out] [animation-delay:-17s]" />
      </div>

      <style jsx>{`
        @keyframes logoFloat {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-20px) rotate(3deg);
          }
        }
        @keyframes fadeInUp {
          from {
            transform: translateY(40px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes float {
          0%,
          100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(40px, -40px) scale(1.05);
          }
          66% {
            transform: translate(-30px, 30px) scale(0.95);
          }
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;
