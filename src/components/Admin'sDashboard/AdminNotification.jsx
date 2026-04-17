import React, { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../../firebase";

// Utility to format Firestore Timestamp or JS Date for display
const formatDate = (dt) => {
  if (!dt) return "";
  const date =
    dt && dt.seconds != null
      ? new Date(dt.seconds * 1000)
      : typeof dt === "string"
      ? new Date(dt)
      : dt;
  return date.toLocaleString();
};

// Icons by notification type with gray-based styling and responsive sizing
const getIcon = (type) => {
  switch (type) {
    case "tenant_request":
      return (
        <span
          className="rounded-full bg-gray-100 text-gray-700 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl"
          title="New PG Request"
        >
          📨
        </span>
      );
    case "booking":
      return (
        <span
          className="rounded-full bg-gray-100 text-gray-700 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl"
          title="Booking"
        >
          🏠
        </span>
      );
    case "owner_request":
      return (
        <span
          className="rounded-full bg-gray-100 text-gray-700 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl"
          title="Owner Request"
        >
          🏢
        </span>
      );
    case "update":
      return (
        <span
          className="rounded-full bg-gray-100 text-gray-700 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl"
          title="Update"
        >
          ✏️
        </span>
      );
    default:
      return (
        <span
          className="rounded-full bg-gray-200 text-gray-500 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl"
          title="Info"
        >
          ℹ️
        </span>
      );
  }
};

const AdminNotification = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch notifications from Firestore on mount
  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(collection(db, "adminNotifications"));
        const notes = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
          );
        setNotifications(notes);
      } catch (e) {
        console.error("Error fetching notifications:", e);
        setNotifications([]);
      }
      setLoading(false);
    };
    fetchNotifications();
  }, []);

  // Mark notification as read and update local state
  const markAsRead = async (id) => {
    try {
      await updateDoc(doc(db, "adminNotifications", id), { isRead: true });
      setNotifications((n) =>
        n.map((item) => (item.id === id ? { ...item, isRead: true } : item))
      );
    } catch (e) {
      console.error("Error marking as read:", e);
    }
  };

  // Delete single notification
  const deleteNotification = async (id) => {
    try {
      await deleteDoc(doc(db, "adminNotifications", id));
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      console.error("Error deleting notification:", e);
    }
  };

  // Delete all notifications
  const deleteAllNotifications = async () => {
    try {
      const ids = notifications.map((n) => n.id);
      await Promise.all(
        ids.map((id) => deleteDoc(doc(db, "adminNotifications", id)))
      );
      setNotifications([]);
    } catch (e) {
      console.error("Error deleting all notifications:", e);
    }
  };

  return (
    <div className="w-full min-h-[60vh] bg-gray-50 flex items-start justify-center px-2 sm:px-4 md:px-6 py-4 md:py-6">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl border border-gray-200 px-3 sm:px-5 md:px-8 py-4 sm:py-6 md:py-8">
        {/* Header + Clear all */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 text-center sm:text-left tracking-tight">
            Admin Notifications
          </h2>

          {notifications.length > 0 && !loading && (
            <button
              onClick={deleteAllNotifications}
              className="text-xs sm:text-sm px-3 py-1.5 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-900 hover:text-white transition"
            >
              Clear all
            </button>
          )}
        </div>

        {/* Loading / empty states */}
        {loading ? (
          <div className="text-gray-700 text-sm sm:text-base md:text-lg text-center py-16 sm:py-20 md:py-24 animate-pulse">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-gray-500 text-sm sm:text-base md:text-lg text-center py-12 sm:py-16">
            You have no notifications.
          </div>
        ) : (
          <ul className="space-y-4 sm:space-y-5 md:space-y-6">
            {notifications.map((note) => (
              <li
                key={note.id}
                className={`flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 md:gap-5 p-3 sm:p-4 md:p-5 rounded-2xl transition border ${
                  note.isRead
                    ? "bg-gray-50 border-gray-200"
                    : "bg-gray-900/95 border-gray-800"
                }`}
              >
                {/* icon */}
                <div className="flex-shrink-0">{getIcon(note.type)}</div>

                {/* content */}
                <div className="flex-1 w-full">
                  <p
                    className={`font-semibold text-sm sm:text-base md:text-lg ${
                      note.isRead ? "text-gray-600" : "text-gray-50"
                    }`}
                  >
                    {note.text}
                  </p>

                  {note.tenantEmail && (
                    <div className="text-xs sm:text-sm text-gray-400 mt-1">
                      <span className="font-semibold text-gray-300">
                        Tenant:{" "}
                      </span>
                      <span>{note.tenantName || note.tenantEmail}</span>
                    </div>
                  )}

                  {note.ownerEmail && (
                    <div className="text-xs sm:text-sm text-gray-400 mt-1">
                      <span className="font-semibold text-gray-300">
                        Owner:{" "}
                      </span>
                      <span>{note.ownerName || note.ownerEmail}</span>
                    </div>
                  )}

                  {note.invoiceUrl && (
                    <div className="text-xs sm:text-sm mt-1">
                      <span className="font-semibold text-gray-300">
                        Invoice:{" "}
                      </span>
                      <a
                        href={note.invoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-gray-100 hover:text-white"
                      >
                        View invoice image
                      </a>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-[11px] sm:text-xs text-gray-400">
                      {formatDate(note.createdAt)}
                    </span>

                    {!note.isRead && (
                      <button
                        className="px-2 py-0.5 rounded-full bg-white text-gray-900 text-[11px] sm:text-xs font-medium hover:bg-gray-100 transition"
                        onClick={() => markAsRead(note.id)}
                      >
                        Mark as read
                      </button>
                    )}

                    {/* delete single */}
                    <button
                      className="ml-auto text-[11px] sm:text-xs px-2 py-0.5 rounded-full border border-gray-500 text-gray-300 hover:bg-red-600 hover:border-red-600 hover:text-white transition"
                      onClick={() => deleteNotification(note.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminNotification;
