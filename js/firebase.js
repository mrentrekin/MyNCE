// Firebase initialization for the MyNCE web study companion.
// Shares the same project as the iOS app (mynce-f0d8c), so sign-in and
// progress sync across web and app for the same account.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAb-t0XDNk7dfFAgq_lxq9984XAWWA9Fis",
  authDomain: "mynce-f0d8c.firebaseapp.com",
  projectId: "mynce-f0d8c",
  storageBucket: "mynce-f0d8c.firebasestorage.app",
  messagingSenderId: "181364027784",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Keep the session across reloads/tabs.
setPersistence(auth, browserLocalPersistence).catch(() => {});
