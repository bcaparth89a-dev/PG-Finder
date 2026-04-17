// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB82UMA7SkorA3cF3tI0_YdHQ6gCLH9qDo",
  authDomain: "pg-finder-72503.firebaseapp.com",
  projectId: "pg-finder-72503",
  storageBucket: "pg-finder-72503.firebasestorage.app",
  messagingSenderId: "127436268275",
  appId: "1:127436268275:web:feb7cc9602f8500fb08d86",
  measurementId: "G-S2PPVEFKYG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Authentication
export const auth = getAuth(app);

// Export the app instance
export default app;
