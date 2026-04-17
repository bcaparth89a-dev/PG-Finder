// auth.js
import { collection, doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import { uploadImageToCloudinary, uploadMultipleImagesToCloudinary } from "./utils/uploadToCloudinary";

// Check if email already exists
export const checkEmailExists = async (email, collectionName) => {
  const docRef = doc(db, collectionName, email);
  const docSnap = await getDoc(docRef);
  return docSnap.exists();
};

// Login user - Verify email and password, return user data (including role)
export const loginUser = async (email, password, userType) => {
  try {
    const collectionName =
      userType === "admin"
        ? "admins"
        : userType === "owner"
        ? "owners"
        : "tenants";
    const userDoc = await getDoc(doc(db, collectionName, email));
    if (!userDoc.exists()) {
      throw new Error("User not found. Please check your email.");
    }
    const userData = userDoc.data();
    if (userData.password !== password) {
      throw new Error("Incorrect password. Please try again.");
    }
    // Always return the role for correct dashboard routing
    const { password: _, ...userDataWithoutPassword } = userData;
    return {
      success: true,
      user: {
        email: email,
        role: userData.role || userType,
        ...userDataWithoutPassword
      }
    };
  } catch (error) {
    console.error("Login error:", error);
    throw error; // Let the caller handle display/navigation
  }
};

// Add admin (unchanged)
export const addAdmin = async (adminData) => {
  try {
    const emailExists = await checkEmailExists(adminData.email, "admins");
    if (emailExists) {
      throw new Error("Email already registered");
    }
    await setDoc(doc(db, "admins", adminData.email), {
      ...adminData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      role: "admin",
      status: "active"
    });
    return adminData.email;
  } catch (error) {
    console.error("Error adding admin:", error);
    throw error;
  }
};

// Add owner data to Firestore with Cloudinary uploads
export const addOwner = async (ownerData, idPhoto, pgPhotos) => {
  try {
    const emailExists = await checkEmailExists(ownerData.email, "owners");
    if (emailExists) {
      throw new Error("Email already registered");
    }
    const idPhotoURL = await uploadImageToCloudinary(
      idPhoto,
      "owners",
      ownerData.email,
      "id-photo"
    );
    const pgPhotoURLs = await uploadMultipleImagesToCloudinary(
      pgPhotos,
      "owners",
      ownerData.email,
      "pg-photo"
    );
    await setDoc(doc(db, "owners", ownerData.email), {
      ...ownerData,
      idPhotoURL,
      pgPhotoURLs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      role: "owner",
      status: "pending_verification",
      verified: false
    });
    return ownerData.email;
  } catch (error) {
    console.error("Error adding owner:", error);
    throw error;
  }
};

// Add tenant (unchanged)
export const addTenant = async (tenantData, idPhoto) => {
  try {
    const emailExists = await checkEmailExists(tenantData.email, "tenants");
    if (emailExists) {
      throw new Error("Email already registered");
    }
    const idPhotoURL = await uploadImageToCloudinary(
      idPhoto,
      "tenants",
      tenantData.email,
      "id-photo"
    );
    await setDoc(doc(db, "tenants", tenantData.email), {
      ...tenantData,
      idPhotoURL,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      role: "tenant",
      status: "active",
      verified: false
    });
    return tenantData.email;
  } catch (error) {
    console.error("Error adding tenant:", error);
    throw error;
  }
};
