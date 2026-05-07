import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth"; // <-- FIX #2: You must import getAuth!

const firebaseConfig = {
  apiKey: "AIzaSyBq8ueBpM8oScRU7cQvv5kRV8inHhfemp0",
  authDomain: "pranavproject-d2d93.firebaseapp.com",
  projectId: "pranavproject-d2d93",
  storageBucket: "pranavproject-d2d93.firebasestorage.app",
  messagingSenderId: "725309637182",
  appId: "1:725309637182:web:9db08134bc6c2c525c476f",
  measurementId: "G-902R61TN51"
};

// FIX #1: Added "export" to app so App.jsx can read it
export const app = initializeApp(firebaseConfig); 
export const analytics = getAnalytics(app);
export const db = getFirestore(app);
export const auth = getAuth(app);