import React, { useEffect, useState } from "react";
import { db } from "../../firebase";
import {
  collection,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import AdminProfileCard from "../Admin'sDashboard/ProfileCard";
import OwnerProfileCard from "../Owner'sDashboard/ProfileCard";
import TenantProfileCard from "../Tenant'sDashboard/ProfileCard";

const fetchUsersOfType = async (type) => {
  const snap = await getDocs(collection(db, type));
  return snap.docs
    .map((d) => ({ id: d.id, userType: type, ...d.data() }))
    .filter((u) => u.verified !== false);
};

const Users = () => {
  const [admins, setAdmins] = useState([]);
  const [owners, setOwners] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editError, setEditError] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("owners");
  const [profileModal, setProfileModal] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const loadUsers = async () => {
      setUsersLoading(true);
      try {
        const [adminsData, ownersData, tenantsData] = await Promise.all([
          fetchUsersOfType("admins"),
          fetchUsersOfType("owners"),
          fetchUsersOfType("tenants"),
        ]);
        setAdmins(adminsData);
        setOwners(ownersData);
        setTenants(tenantsData);
      } catch (error) {
        console.error("Error loading users:", error);
      }
      setUsersLoading(false);
    };
    loadUsers();
  }, []);

  const handleDelete = async (userId, userType) => {
    if (!window.confirm(`Delete this ${userType.slice(0, -1)}?`)) return;
    try {
      await deleteDoc(doc(db, userType, userId));
      if (userType === "admins") {
        setAdmins((arr) => arr.filter((u) => u.id !== userId));
      } else if (userType === "owners") {
        setOwners((arr) => arr.filter((u) => u.id !== userId));
      } else {
        setTenants((arr) => arr.filter((u) => u.id !== userId));
      }
    } catch (error) {
      alert("Error deleting user. Please try again.");
    }
  };

  const handleEdit = (user, userType) => {
    setEditUser({ user, userType });
    setEditForm({
      fullName: user.fullName || "",
      email: user.email || "",
      password: user.password || "",
      confirmPassword: user.password || "",
    });
    setEditError("");
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setEditError("");
    setLoading(true);

    if (!editForm.fullName.trim() || !editForm.email.trim()) {
      setEditError("Name and email are required.");
      setLoading(false);
      return;
    }
    if (editForm.password !== editForm.confirmPassword) {
      setEditError("Passwords do not match!");
      setLoading(false);
      return;
    }

    try {
      const { fullName, email, password } = editForm;
      await updateDoc(doc(db, editUser.userType, editUser.user.id), {
        fullName,
        email,
        password,
      });

      if (editUser.userType === "admins") {
        setAdmins((arr) =>
          arr.map((u) =>
            u.id === editUser.user.id ? { ...u, fullName, email, password } : u
          )
        );
      } else if (editUser.userType === "owners") {
        setOwners((arr) =>
          arr.map((u) =>
            u.id === editUser.user.id ? { ...u, fullName, email, password } : u
          )
        );
      } else {
        setTenants((arr) =>
          arr.map((u) =>
            u.id === editUser.user.id ? { ...u, fullName, email, password } : u
          )
        );
      }
      setEditUser(null);
      setEditForm(null);
    } catch (err) {
      setEditError("Error saving user data. Try again.");
    }
    setLoading(false);
  };

  const handleEditCancel = () => {
    setEditUser(null);
    setEditForm(null);
    setEditError("");
  };

  const handleAdd = (userType) => {
    if (userType === "admins") navigate("/admin-register");
    else if (userType === "owners") navigate("/owner-register");
    else navigate("/tenant-register");
  };

  const allUsers = [
    ...admins.map((u) => ({ ...u, label: "Admin" })),
    ...owners.map((u) => ({ ...u, label: "Owner" })),
    ...tenants.map((u) => ({ ...u, label: "Tenant" })),
  ];

  const handleShowProfile = (user, userType) => {
    setProfileLoading(true);
    setProfileModal(null);
    setTimeout(() => {
      setProfileModal({ type: userType, user });
      setProfileLoading(false);
    }, 200);
  };

  const UserTable = ({ data, userType, label, showType }) => (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 sm:mb-8 gap-4">
        <h3 className="font-bold text-2xl sm:text-3xl text-gray-900 tracking-tight">
          {label} ({data.length})
        </h3>
        {userType && (
          <button
            onClick={() => handleAdd(userType)}
            className="px-6 py-2.5 bg-black text-white rounded-2xl hover:bg-gray-800 font-semibold text-sm sm:text-base shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap"
          >
            + Add {label.slice(0, -1)}
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div className="text-center py-16 px-4">
          <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-2xl flex items-center justify-center">
            <svg
              className="w-10 h-10 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <h4 className="text-xl font-bold text-gray-700 mb-2">
            No {label.toLowerCase()} found
          </h4>
          <p className="text-gray-500 mb-6">
            Get started by adding your first {label.slice(0, -1).toLowerCase()}.
          </p>
          {userType && (
            <button
              onClick={() => handleAdd(userType)}
              className="px-8 py-3 bg-black text-white rounded-2xl font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200"
            >
              + Create First {label.slice(0, -1)}
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full text-sm sm:text-base">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  {showType && (
                    <th className="px-6 py-4 text-left font-bold text-gray-800 uppercase tracking-wider text-xs">
                      Type
                    </th>
                  )}
                  <th className="px-6 py-4 text-left font-bold text-gray-800 uppercase tracking-wider text-xs">
                    Name
                  </th>
                  <th className="px-6 py-4 text-left font-bold text-gray-800 uppercase tracking-wider text-xs">
                    Email
                  </th>
                  <th className="px-6 py-4 text-left font-bold text-gray-800 uppercase tracking-wider text-xs">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map((user, index) => (
                  <tr
                    key={user.id}
                    className="hover:bg-gray-50/50 transition-all duration-200 border-b border-gray-50 last:border-b-0"
                  >
                    {showType && (
                      <td className="px-6 py-5 font-semibold">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            user.label === "Admin"
                              ? "bg-blue-100 text-blue-800"
                              : user.label === "Owner"
                              ? "bg-green-100 text-green-800"
                              : "bg-purple-100 text-purple-800"
                          }`}
                        >
                          {user.label}
                        </span>
                      </td>
                    )}
                    <td className="px-6 py-5 font-medium text-gray-900 max-w-[200px] sm:max-w-[250px] truncate sm:truncate-none">
                      {user.fullName}
                    </td>
                    <td className="px-6 py-5 text-gray-700 max-w-[250px] sm:max-w-[300px] truncate sm:truncate-none">
                      {user.email}
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                        <button
                          onClick={() =>
                            handleShowProfile(user, user.userType || userType)
                          }
                          className="px-4 py-2 bg-green-100 hover:bg-green-200 text-green-800 text-sm font-semibold rounded-xl transition-all duration-200 hover:shadow-md whitespace-nowrap"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() =>
                            handleEdit(user, user.userType || userType)
                          }
                          className="px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 text-sm font-semibold rounded-xl transition-all duration-200 hover:shadow-md whitespace-nowrap"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() =>
                            handleDelete(user.id, user.userType || userType)
                          }
                          className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-800 text-sm font-semibold rounded-xl transition-all duration-200 hover:shadow-md whitespace-nowrap"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  const tabs = [
    { key: "owners", label: "Owners", count: owners.length },
    { key: "tenants", label: "Tenants", count: tenants.length },
    { key: "admins", label: "Admins", count: admins.length },
    { key: "all", label: "All Users", count: allUsers.length },
  ];

  let tabContent = null;
  if (activeTab === "owners") {
    tabContent = <UserTable data={owners} userType="owners" label="Owners" />;
  } else if (activeTab === "tenants") {
    tabContent = (
      <UserTable data={tenants} userType="tenants" label="Tenants" />
    );
  } else if (activeTab === "admins") {
    tabContent = <UserTable data={admins} userType="admins" label="Admins" />;
  } else {
    tabContent = <UserTable data={allUsers} label="All Users" showType />;
  }

  let profileCard = null;
  if (profileModal) {
    if (profileModal.type === "admins") {
      profileCard = <AdminProfileCard user={profileModal.user} />;
    } else if (profileModal.type === "owners") {
      profileCard = <OwnerProfileCard ownerId={profileModal.user.id} />;
    } else if (profileModal.type === "tenants") {
      profileCard = <TenantProfileCard user={profileModal.user} />;
    }
  }

  return (
    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div className="text-center sm:text-left">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black bg-gradient-to-r from-gray-900 to-black bg-clip-text text-transparent mb-2">
          Users Management
        </h1>
        <p className="text-xl text-gray-600 font-medium">
          Manage all your platform users with ease
        </p>
      </div>

      {/* Loading State */}
      {usersLoading && (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
        </div>
      )}

      {/* Tabs */}
      {!usersLoading && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2 -m-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 sm:px-6 py-3 rounded-2xl font-bold text-sm sm:text-base transition-all duration-200 shadow-sm border-2 ${
                  activeTab === tab.key
                    ? "bg-black text-white border-black shadow-lg shadow-black/10 transform scale-105"
                    : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300 hover:shadow-md hover:scale-[1.02]"
                }`}
              >
                {tab.label}
                <span
                  className={`ml-1.5 px-2 py-0.5 rounded-full text-xs font-bold ${
                    activeTab === tab.key
                      ? "bg-white/20 backdrop-blur-sm"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
        </div>
      )}

      {/* Content */}
      {!usersLoading && tabContent}

      {/* Profile Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in zoom-in duration-200">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200">
            <div className="p-6 sm:p-8 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white/80">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-gray-900">
                  User Profile
                </h3>
                <button
                  onClick={() => setProfileModal(null)}
                  className="p-2 rounded-2xl text-gray-400 hover:bg-gray-200 hover:text-gray-900 transition-all duration-200 text-2xl font-bold"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="overflow-y-auto max-h-[calc(90vh-120px)] p-6 sm:p-8">
              {profileLoading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-400 mx-auto mb-4"></div>
                    <p className="text-lg text-gray-600 font-medium">
                      Loading profile...
                    </p>
                  </div>
                </div>
              ) : (
                profileCard
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200 max-h-[95vh] overflow-y-auto">
            <div className="p-6 sm:p-8 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <h3 className="text-2xl font-black text-gray-900 mb-1">
                Edit User
              </h3>
              <p className="text-gray-600 font-medium">
                Update user information
              </p>
            </div>
            <form onSubmit={handleEditSave} className="p-6 sm:p-8 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Full Name
                  </label>
                  <input
                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-black/10 focus:border-black transition-all duration-200 text-lg placeholder-gray-400"
                    value={editForm.fullName}
                    onChange={(e) =>
                      setEditForm({ ...editForm, fullName: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Email
                  </label>
                  <input
                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-black/10 focus:border-black transition-all duration-200 text-lg placeholder-gray-400"
                    type="email"
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm({ ...editForm, email: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Password
                  </label>
                  <input
                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-black/10 focus:border-black transition-all duration-200 text-lg placeholder-gray-400"
                    type="password"
                    value={editForm.password}
                    onChange={(e) =>
                      setEditForm({ ...editForm, password: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">
                    Confirm Password
                  </label>
                  <input
                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-black/10 focus:border-black transition-all duration-200 text-lg placeholder-gray-400"
                    type="password"
                    value={editForm.confirmPassword}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        confirmPassword: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              {editError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-sm font-medium">
                  {editError}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-6 py-4 bg-black text-white rounded-2xl font-bold text-lg shadow-xl hover:shadow-2xl hover:-translate-y-0.5 hover:bg-gray-900 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2 inline-block"></div>
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
                <button
                  type="button"
                  className="flex-1 px-6 py-4 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-2xl font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
                  onClick={handleEditCancel}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
