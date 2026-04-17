import React, { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import OwnerProfileCard from "./ProfileCard";
import { useParams, useNavigate } from "react-router-dom";

const OwnerProfilePage = ({ owner: passedOwner }) => {
  const { ownerId: paramOwnerId } = useParams?.() || {};
  const navigate = useNavigate?.() || (() => {});
  const ownerId = passedOwner?.id || paramOwnerId;
  const [owner, setOwner] = useState(passedOwner || null);
  const [loading, setLoading] = useState(!passedOwner);

  useEffect(() => {
    if (!passedOwner && ownerId) {
      const fetchOwner = async () => {
        setLoading(true);
        try {
          const docRef = doc(db, "owners", ownerId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setOwner({ id: docSnap.id, ...docSnap.data() });
          }
        } catch (error) {
          console.error("Error fetching owner:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchOwner();
    }
  }, [ownerId, passedOwner]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/50">
      {/* Professional Responsive Container */}
      <div className="px-3 xs:px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 py-6 xs:py-8 sm:py-10 md:py-12 lg:py-14 xl:py-16">
        <div className="max-w-xs xs:max-w-sm sm:max-w-md md:max-w-lg lg:max-w-2xl xl:max-w-3xl 2xl:max-w-4xl mx-auto w-full">
          {/* Professional Header Gradient */}
          <div className="w-full bg-gradient-to-r from-emerald-500/10 via-slate-50 to-emerald-500/5 backdrop-blur-sm border border-emerald-100/50 rounded-3xl sm:rounded-[2.5rem] md:rounded-[3rem] shadow-xl md:shadow-2xl lg:shadow-[0_20px_60px_rgba(0,0,0,0.08)] mb-6 sm:mb-8 md:mb-10 lg:mb-12 overflow-hidden">
            {/* Loading State - Professional */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-12 sm:py-16 md:py-20 lg:py-24 px-6 sm:px-8 md:px-12 text-center">
                <div className="w-12 sm:w-14 md:w-16 h-12 sm:h-14 md:h-16 bg-gradient-to-r from-emerald-400/20 to-emerald-500/20 rounded-3xl sm:rounded-[1.75rem] flex items-center justify-center mb-4 sm:mb-6 md:mb-8 shadow-lg animate-pulse">
                  <svg
                    className="w-6 sm:w-7 md:w-8 h-6 sm:h-7 md:h-8 text-emerald-500 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                </div>
                <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black text-slate-900 mb-2 px-2">
                  Loading Profile
                </h2>
                <p className="text-sm sm:text-base md:text-lg text-emerald-700/80 font-semibold max-w-sm mx-auto leading-relaxed">
                  Fetching owner details and accommodation information...
                </p>
              </div>
            )}

            {/* Owner Not Found - Professional */}
            {!loading && !owner && (
              <div className="flex flex-col items-center justify-center py-12 sm:py-16 md:py-20 lg:py-24 px-6 sm:px-8 md:px-12 text-center">
                <div className="w-16 sm:w-20 md:w-24 lg:w-28 h-16 sm:h-20 md:h-24 lg:h-28 bg-gradient-to-r from-slate-200/60 to-slate-300/60 rounded-3xl sm:rounded-[2rem] md:rounded-[2.5rem] flex items-center justify-center mb-6 sm:mb-8 md:mb-10 shadow-xl hover:shadow-2xl transition-all duration-300 group">
                  <svg
                    className="w-8 sm:w-10 md:w-12 lg:w-14 h-8 sm:h-10 md:h-12 lg:h-14 text-slate-400 group-hover:text-slate-500 transition-colors"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-slate-900 mb-3 sm:mb-4 md:mb-6 px-2 leading-tight">
                  Owner Not Found
                </h2>
                <p className="text-sm sm:text-base md:text-lg text-slate-600 font-semibold max-w-md mx-auto leading-relaxed mb-6 sm:mb-8">
                  The owner profile you're looking for doesn't exist or has been
                  removed.
                </p>
                <button
                  onClick={() => navigate(-1)}
                  className="px-6 sm:px-8 md:px-10 lg:px-12 py-3 sm:py-3.5 md:py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-bold text-sm sm:text-base md:text-lg rounded-2xl sm:rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-300 border border-emerald-500/50 hover:border-emerald-600/70 active:scale-95 transform"
                >
                  ← Back to Search
                </button>
              </div>
            )}

            {/* Owner Profile Card - Perfect Integration */}
            {!loading && owner && (
              <div className="p-4 xs:p-5 sm:p-6 md:p-8 lg:p-10 xl:p-12 transition-all duration-500">
                <OwnerProfileCard user={owner} />
              </div>
            )}
          </div>

          {/* Additional Professional Footer (Optional) */}
          {!loading && owner && (
            <div className="text-center pt-6 sm:pt-8 md:pt-10 pb-8 sm:pb-10 md:pb-12">
              <p className="text-xs sm:text-sm md:text-base text-slate-500/80 font-medium max-w-md mx-auto leading-relaxed">
                Profile data securely loaded from Firebase Firestore
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OwnerProfilePage;
