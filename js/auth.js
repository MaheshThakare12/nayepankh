// ============================================================
//  auth.js — Login & Register Logic (Firebase Auth)
//  NayePankh Foundation Platform
// ============================================================

import { auth, db } from "./firebase-config.js";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  setPersistence,
  sendPasswordResetEmail,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
  // ── Tab Switching ─────────────────────────────────────────
  const loginTab = document.getElementById("login-tab");
  const registerTab = document.getElementById("register-tab");
  const loginForm = document.getElementById("login-form-container");
  const registerForm = document.getElementById("register-form-container");

  loginTab?.addEventListener("click", () => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    loginForm.classList.add("active");
    registerForm.classList.remove("active");
  });

  registerTab?.addEventListener("click", () => {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    registerForm.classList.add("active");
    loginForm.classList.remove("active");
  });

  // ── REGISTER ─────────────────────────────────────────────
  const registerFormEl = document.getElementById("register-form");
  registerFormEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirmPassword = document.getElementById("reg-confirm-password").value;

    // Validation
    let hasError = false;
    if (!name) { showError("reg-name-error", "Name is required."); hasError = true; }
    if (!email) { showError("reg-email-error", "Email is required."); hasError = true; }
    if (password.length < 6) { showError("reg-password-error", "Password must be at least 6 characters."); hasError = true; }
    if (password !== confirmPassword) { showError("reg-confirm-error", "Passwords do not match."); hasError = true; }
    if (hasError) return;

    setLoadingState("register-btn", true);

    try {
      await setPersistence(auth, browserLocalPersistence);

      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Update display name
      await updateProfile(user, { displayName: name });

      // Save to Firestore users collection
      await setDoc(doc(db, "users", user.uid), {
        name,
        email,
        role: "volunteer",
        createdAt: serverTimestamp()
      });

      showSuccess("register-success", "Account created! Redirecting...");
      setTimeout(() => { window.location.href = "dashboard.html"; }, 2000);

    } catch (err) {
      handleAuthError(err, "register-general-error");
    } finally {
      setLoadingState("register-btn", false);
    }
  });

  // ── LOGIN ─────────────────────────────────────────────────
  const loginFormEl = document.getElementById("login-form");
  loginFormEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    let hasError = false;
    if (!email) { showError("login-email-error", "Email is required."); hasError = true; }
    if (!password) { showError("login-password-error", "Password is required."); hasError = true; }
    if (hasError) return;

    setLoadingState("login-btn", true);

    try {
      await setPersistence(auth, browserLocalPersistence);
      await signInWithEmailAndPassword(auth, email, password);
      showSuccess("login-success", "Login successful! Redirecting...");
      setTimeout(() => { window.location.href = "dashboard.html"; }, 1500);

    } catch (err) {
      handleAuthError(err, "login-general-error");
    } finally {
      setLoadingState("login-btn", false);
    }
  });

  // ── GOOGLE LOGIN ─────────────────────────────────────────
  const googleBtn = document.getElementById("google-login-btn");
  googleBtn?.addEventListener("click", async () => {
    clearErrors();
    googleBtn.disabled = true;
    googleBtn.dataset.originalHtml = googleBtn.innerHTML;

    try {
      await setPersistence(auth, browserLocalPersistence);

      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          name: user.displayName || user.email?.split("@")[0] || "Volunteer",
          email: user.email,
          role: "volunteer",
          createdAt: serverTimestamp()
        });
      }

      showSuccess("login-success", "Google login successful! Redirecting...");
      setTimeout(() => { window.location.href = "dashboard.html"; }, 800);
    } catch (err) {
      handleAuthError(err, "login-general-error");
    } finally {
      googleBtn.disabled = false;
      googleBtn.innerHTML = googleBtn.dataset.originalHtml || "Continue with Google";
    }
  });

  // ── FORGOT PASSWORD ───────────────────────────────────────
  const forgotPasswordLink = document.getElementById("forgot-password");
  forgotPasswordLink?.addEventListener("click", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    if (!email) {
      showError("login-email-error", "Enter your email above to reset password.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      showSuccess("login-success", "Password reset email sent! Check your inbox.");
    } catch (err) {
      handleAuthError(err, "login-general-error");
    }
  });
});

// ── Helper Functions ──────────────────────────────────────
function showError(id, message) {
  const el = document.getElementById(id);
  if (el) { el.textContent = message; el.classList.add("show"); }
}

function showSuccess(id, message) {
  const el = document.getElementById(id);
  if (el) { el.textContent = message; el.classList.add("show"); }
}

function clearErrors() {
  document.querySelectorAll(".error-msg, .success-msg").forEach(el => {
    el.textContent = "";
    el.classList.remove("show");
  });
}

function setLoadingState(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  btn.textContent = loading ? "Please wait..." : btn.getAttribute("data-original-text") || "Submit";
}

function handleAuthError(err, errorId) {
  const messages = {
    "auth/email-already-in-use": "This email is already registered. Try logging in.",
    "auth/invalid-email": "Invalid email address.",
    "auth/weak-password": "Password should be at least 6 characters.",
    "auth/operation-not-allowed": "Email/password sign-in is not enabled in Firebase Authentication yet.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled before it finished.",
    "auth/popup-blocked": "Google sign-in popup was blocked by the browser.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/invalid-credential": "Invalid email or password.",
    "auth/too-many-requests": "Too many failed attempts. Please try again later.",
    "auth/network-request-failed": "Firebase request failed. Check your internet and Firebase authorized domain settings."
  };
  const message = messages[err.code] || `Error: ${err.code || "unknown"} - ${err.message || "Unknown authentication error."}`;
  showError(errorId, message);
  console.error("Auth Error:", err);
}
