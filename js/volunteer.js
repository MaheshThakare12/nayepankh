// ============================================================
//  volunteer.js — Volunteer Registration Form Logic
//  NayePankh Foundation Platform
// ============================================================

import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("volunteer-form");
  const successModal = document.getElementById("success-modal");
  const modalClose = document.getElementById("modal-close");

  // Auto-fill email if user is logged in
  onAuthStateChanged(auth, (user) => {
    if (user) {
      const emailInput = document.getElementById("vol-email");
      const nameInput = document.getElementById("vol-name");
      if (emailInput && !emailInput.value) emailInput.value = user.email || "";
      if (nameInput && !nameInput.value) nameInput.value = user.displayName || "";
    }
  });

  // ── Form Submission ───────────────────────────────────────
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrors();

    // Collect values
    const name = document.getElementById("vol-name").value.trim();
    const email = document.getElementById("vol-email").value.trim();
    const phone = document.getElementById("vol-phone").value.trim();
    const age = parseInt(document.getElementById("vol-age").value, 10);
    const city = document.getElementById("vol-city").value.trim();
    const area = document.getElementById("vol-area").value;
    const availRadio = document.querySelector('input[name="availability"]:checked');
    const message = document.getElementById("vol-message").value.trim();

    // Validate
    let hasError = false;

    if (!name) { showError("vol-name-error", "Full name is required."); hasError = true; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError("vol-email-error", "Valid email is required.");
      hasError = true;
    }
    if (!phone || !/^\d{10}$/.test(phone)) {
      showError("vol-phone-error", "Enter a valid 10-digit phone number.");
      hasError = true;
    }
    if (!age || age < 16) { showError("vol-age-error", "You must be at least 16 years old."); hasError = true; }
    if (!city) { showError("vol-city-error", "City is required."); hasError = true; }
    if (!area) { showError("vol-area-error", "Please select an area of interest."); hasError = true; }
    if (!availRadio) { showError("vol-avail-error", "Please select your availability."); hasError = true; }

    if (hasError) return;

    const submitBtn = document.getElementById("vol-submit");
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";

    try {
      // Get current user ID (optional)
      const currentUser = auth.currentUser;

      // Save to Firestore
      await addDoc(collection(db, "volunteers"), {
        name,
        email,
        phone,
        age,
        city,
        areaOfInterest: area,
        availability: availRadio.value,
        message: message || "",
        userId: currentUser ? currentUser.uid : null,
        submittedAt: serverTimestamp()
      });

      // Show success modal
      showSuccessModal();

      // Redirect after 2 seconds
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 2500);

    } catch (err) {
      console.error("Error submitting form:", err);
      showError("form-general-error", "Submission failed. Please try again. Make sure Firebase is configured.");
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Application";
    }
  });

  // ── Modal Close ───────────────────────────────────────────
  modalClose?.addEventListener("click", closeSuccessModal);
  successModal?.addEventListener("click", (e) => {
    if (e.target === successModal) closeSuccessModal();
  });

  function showSuccessModal() {
    successModal?.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeSuccessModal() {
    successModal?.classList.remove("active");
    document.body.style.overflow = "";
  }
});

// ── Helper: Show Inline Errors ────────────────────────────
function showError(id, message) {
  const el = document.getElementById(id);
  if (el) { el.textContent = message; el.classList.add("show"); }
}

function clearErrors() {
  document.querySelectorAll(".field-error").forEach(el => {
    el.textContent = "";
    el.classList.remove("show");
  });
}
