import React, { useEffect, useState } from "react";
import { db } from "../../firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";

const OwnerNotifications = ({ ownerEmail }) => {
  const [notifications, setNotifications] = useState([]);
  const [clearing, setClearing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!ownerEmail) return;
    const q = query(
      collection(db, "ownerNotifications"),
      where("ownerEmail", "==", ownerEmail)
    );
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const notes = [];
      querySnapshot.forEach((docu) => {
        notes.push({ id: docu.id, ...docu.data() });
        if (!docu.data().isRead)
          updateDoc(doc(db, "ownerNotifications", docu.id), { isRead: true });
      });
      notes.sort(
        (a, b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.()
      );
      setNotifications(notes);
    });
    return () => unsubscribe();
  }, [ownerEmail]);

  const handleClearAll = async () => {
    if (notifications.length === 0 || clearing) return;
    setClearing(true);
    try {
      const batch = writeBatch(db);
      notifications.forEach((n) =>
        batch.delete(doc(db, "ownerNotifications", n.id))
      );
      await batch.commit();
    } catch {
      alert("Failed to clear notifications.");
    }
    setClearing(false);
  };

  const handleDeleteNotification = async (id) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, "ownerNotifications", id));
    } catch {
      alert("Failed to delete notification.");
    }
    setDeletingId(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 w-full flex flex-col items-center px-2 sm:px-4 lg:px-0 py-4 sm:py-6">
      {/* Responsive Header */}
      <header className="w-full max-w-4xl mx-auto bg-white sticky top-0 z-30 shadow-sm sm:shadow-lg px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-7 flex items-center justify-center rounded-b-xl sm:rounded-b-2xl mb-4 sm:mb-6">
        <h2 className="text-gray-800 text-2xl sm:text-3xl font-extrabold tracking-tight text-center">
          Notifications
        </h2>
      </header>

      {/* Responsive Main Content */}
      <main className="w-full max-w-4xl flex-1 flex flex-col gap-3 sm:gap-4 lg:gap-5 mx-auto pb-12 sm:pb-16">
        {notifications.length === 0 ? (
          <div className="bg-white shadow-sm sm:shadow rounded-2xl p-8 sm:p-10 lg:p-12 text-lg sm:text-xl lg:text-2xl font-semibold text-gray-400 text-center mt-6 sm:mt-8">
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="w-full bg-white flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4 shadow-sm sm:shadow-md rounded-2xl px-4 sm:px-6 py-4 sm:py-5 border border-gray-200 hover:shadow-lg transition-all"
            >
              {/* Responsive Icon */}
              <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 bg-gray-100 rounded-full flex items-center justify-center flex-none mt-1 sm:mt-0">
                <svg
                  className="w-6 h-6 sm:w-7 sm:h-7 text-gray-700"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11a6 6 0 00-5-5.917V5a2 2 0 10-4 0v.083A6 6 0 004 11v3.159c0 .538-.214 1.055-.595 1.436L2 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              </div>

              {/* Content Section */}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-base sm:text-lg lg:text-xl text-gray-900 break-words leading-relaxed mb-2 sm:mb-3">
                  {n.text}
                </div>

                {/* Responsive Metadata - Grid on mobile, Flex on desktop */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3 lg:gap-4 text-xs sm:text-sm lg:text-base text-gray-600">
                  {n.tenantEmail && (
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <span
                        role="img"
                        aria-label="user"
                        className="text-lg sm:text-xl"
                      >
                        👤
                      </span>
                      <span className="truncate">
                        {n.tenantName || n.tenantEmail}
                      </span>
                    </div>
                  )}
                  {n.relatedOwnerId && (
                    <div className="flex items-center gap-1.5 sm:gap-2 text-gray-500">
                      <span
                        role="img"
                        aria-label="pg"
                        className="text-lg sm:text-xl"
                      >
                        🏠
                      </span>
                      <span className="truncate">{n.relatedOwnerId}</span>
                    </div>
                  )}
                  {n.type && (
                    <div className="flex items-center gap-1.5 sm:gap-2 text-gray-500">
                      <span
                        role="img"
                        aria-label="type"
                        className="text-lg sm:text-xl"
                      >
                        📋
                      </span>
                      <span className="truncate">{n.type}</span>
                    </div>
                  )}
                  {n.invoiceUrl && (
                    <div className="flex items-center gap-1.5 sm:gap-2 text-emerald-600 col-span-2 sm:col-span-1">
                      <span
                        role="img"
                        aria-label="invoice"
                        className="text-lg sm:text-xl"
                      >
                        📄
                      </span>
                      <a
                        href={n.invoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-emerald-700 truncate"
                      >
                        View invoice
                      </a>
                    </div>
                  )}

                  {/* Time - Always right-aligned */}
                  <div className="flex items-center gap-1.5 sm:gap-2 text-gray-400 justify-self-end sm:ml-auto col-span-2 sm:col-auto sm:justify-end">
                    <span
                      role="img"
                      aria-label="date"
                      className="text-lg sm:text-xl"
                    >
                      ⏰
                    </span>
                    <span className="truncate">
                      {n.createdAt?.toDate?.().toLocaleString?.() ?? ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Responsive Delete Button */}
              <button
                onClick={() => handleDeleteNotification(n.id)}
                disabled={deletingId === n.id || clearing}
                className={`flex-shrink-0 rounded-full p-2 sm:p-2.5 bg-transparent hover:bg-red-50 border border-transparent hover:border-red-200 transition-all self-end sm:self-center ${
                  deletingId === n.id || clearing
                    ? "opacity-50 cursor-not-allowed"
                    : "hover:scale-105 active:scale-95"
                }`}
                title="Delete notification"
                aria-label="Delete notification"
              >
                <svg
                  className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-3h4a2 2 0 012 2v2H7V6a2 2 0 012-2zm-5 4h16"
                  />
                </svg>
              </button>
            </div>
          ))
        )}
      </main>

      {/* Responsive Footer */}
      <footer className="w-full max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-0 flex justify-center">
        <button
          className={`flex items-center gap-2.5 sm:gap-3 bg-red-600 hover:bg-red-700 active:scale-95 transition-all px-6 sm:px-8 py-2.5 sm:py-3 rounded-full shadow-lg text-white font-bold text-sm sm:text-base lg:text-lg min-w-[140px] sm:min-w-[160px] ${
            clearing || notifications.length === 0
              ? "opacity-40 cursor-not-allowed"
              : ""
          }`}
          onClick={handleClearAll}
          disabled={clearing || notifications.length === 0}
        >
          <svg
            className="h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-white flex-shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5-3h4a2 2 0 012 2v2H7V6a2 2 0 012-2zm-5 4h16"
            />
          </svg>
          {clearing ? "Clearing..." : "Clear All"}
        </button>
      </footer>
    </div>
  );
};

export default OwnerNotifications;
