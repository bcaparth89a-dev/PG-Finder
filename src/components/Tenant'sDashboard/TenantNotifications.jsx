import React, { useEffect, useState } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  writeBatch,
  doc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../../firebase";

const TenantNotifications = ({ tenantEmail }) => {
  const [notifications, setNotifications] = useState([]);
  const [clearing, setClearing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!tenantEmail) return;
    const q = query(
      collection(db, "tenantNotifications"),
      where("tenantEmail", "==", tenantEmail)
    );
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const notes = [];
      querySnapshot.forEach((docu) => {
        notes.push({ id: docu.id, ...docu.data() });
      });
      notes.sort(
        (a, b) => b.createdAt?.toMillis?.() - a.createdAt?.toMillis?.()
      );
      setNotifications(notes);
    });
    return () => unsubscribe();
  }, [tenantEmail]);

  const handleClearAll = async () => {
    if (notifications.length === 0 || clearing) return;
    setClearing(true);
    try {
      const batch = writeBatch(db);
      notifications.forEach((n) =>
        batch.delete(doc(db, "tenantNotifications", n.id))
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
      await deleteDoc(doc(db, "tenantNotifications", id));
    } catch {
      alert("Failed to delete notification.");
    }
    setDeletingId(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 w-full flex flex-col items-center px-2 sm:px-0">
      <header className="w-full max-w-3xl mx-auto bg-white sticky top-0 z-30 shadow px-6 py-7 flex items-center justify-center rounded-b-2xl mb-6">
        <h2 className="text-gray-800 text-3xl font-extrabold tracking-tight text-center">
          Notifications
        </h2>
      </header>

      <main className="w-full max-w-3xl flex-1 flex flex-col gap-5 mx-auto">
        {notifications.length === 0 ? (
          <div className="bg-white shadow rounded-2xl p-12 text-xl sm:text-2xl font-semibold text-gray-500 text-center mt-8">
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="w-full bg-white flex items-center gap-4 shadow-md rounded-2xl px-6 py-5 border border-gray-200"
            >
              <div className="flex-shrink-0 bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center">
                <svg
                  className="w-7 h-7 text-gray-700"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-5-5.917V5a2 2 0 10-4 0v.083A6 6 0 004 11v3.159c0 .538-.214 1.055-.595 1.436L2 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-lg sm:text-xl text-gray-900 break-words">
                  {n.text}
                </div>
                <div className="flex flex-wrap gap-4 mt-2 text-gray-600 text-sm sm:text-base">
                  {n.ownerEmail && (
                    <div className="flex items-center gap-1">
                      <span role="img" aria-label="owner">
                        👤
                      </span>
                      <span>{n.ownerName || n.ownerEmail}</span>
                    </div>
                  )}
                  {n.type && (
                    <div className="flex items-center gap-1 text-gray-500">
                      <span role="img" aria-label="type">
                        📋
                      </span>
                      <span>{n.type}</span>
                    </div>
                  )}
                  {n.invoiceUrl && (
                    <div className="flex items-center gap-1 text-emerald-600">
                      <span role="img" aria-label="invoice">
                        📄
                      </span>
                      <a
                        href={n.invoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline"
                      >
                        View invoice
                      </a>
                    </div>
                  )}

                  <div className="flex items-center gap-1 text-gray-400 ml-auto">
                    <span role="img" aria-label="date">
                      ⏰
                    </span>
                    <span>
                      {n.createdAt?.toDate?.().toLocaleString?.() ?? ""}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleDeleteNotification(n.id)}
                disabled={deletingId === n.id || clearing}
                className={`ml-4 flex-shrink-0 rounded-full p-2 bg-transparent hover:bg-red-100 border border-transparent hover:border-red-200 transition ${
                  deletingId === n.id || clearing
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
                title="Delete notification"
                aria-label="Delete notification"
              >
                <svg
                  className="h-5 w-5 sm:h-6 sm:w-6 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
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
      <footer className="w-full py-8 flex justify-center">
        <button
          className={`flex items-center gap-3 bg-red-600 hover:bg-red-700 active:scale-95 transition px-8 py-3 rounded-full shadow text-white font-bold text-lg sm:text-xl ${
            clearing || notifications.length === 0
              ? "opacity-40 cursor-not-allowed"
              : ""
          }`}
          onClick={handleClearAll}
          disabled={clearing || notifications.length === 0}
        >
          <svg
            className="h-6 w-6 text-white"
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

export default TenantNotifications;
