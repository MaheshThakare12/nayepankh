// ============================================================
//  firebase-config.js — Firebase Initialization
//  NayePankh Foundation Platform
// ============================================================
//
//  HOW TO GET YOUR FIREBASE CONFIG:
//  1. Go to https://console.firebase.google.com/
//  2. Create a new project (or open an existing one)
//  3. Click the gear icon ⚙️ > Project Settings
//  4. Under "Your apps", click the </> Web icon to register a web app
//  5. Copy the firebaseConfig object shown and paste it below
//  6. Enable Email/Password Authentication:
//     Firebase Console > Authentication > Sign-in method > Email/Password > Enable
//  7. Create Firestore Database:
//     Firebase Console > Firestore Database > Create Database > Start in test mode
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAZW0xMVOBDz36NA-oje1h4_7ZNnUeFIvY",
  authDomain: "nayepankh-platform.firebaseapp.com",
  projectId: "nayepankh-platform",
  storageBucket: "nayepankh-platform.firebasestorage.app",
  messagingSenderId: "606248730042",
  appId: "1:606248730042:web:a5713357144f87e8fbf183",
  measurementId: "G-VGC6Y80NC5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export Auth and Firestore instances for use in other JS files
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
