// Auth — email/password, matching the iOS app. Signing in with the same
// credentials used in the app lands on the same users/{uid} document.

import { auth } from "./firebase.js?v=11";
import { Progress } from "./progress.js?v=11";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

export function friendlyAuthError(code) {
  const map = {
    "auth/invalid-email": "That email address doesn't look right.",
    "auth/missing-password": "Please enter your password.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/user-not-found": "No account found for that email.",
    "auth/email-already-in-use": "An account already exists for that email.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Try again in a moment.",
    "auth/network-request-failed": "Network error. Check your connection.",
  };
  return map[code] || "Something went wrong. Please try again.";
}

export async function signIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUp(email, password, name) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name && name.trim()) {
    try { await updateProfile(cred.user, { displayName: name.trim() }); } catch {}
  }
  return cred.user;
}

export function signOut() {
  return fbSignOut(auth);
}

export function displayNameFor(user) {
  if (!user) return "there";
  if (user.displayName) return user.displayName;
  if (user.email) return user.email.split("@")[0];
  return "there";
}

// Wire auth state to progress sync + a callback for the app shell.
export function onAuth(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      await Progress.attach(user.uid, user.email);
    } else {
      Progress.detach();
    }
    callback(user);
  });
}
