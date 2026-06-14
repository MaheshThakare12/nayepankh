// ============================================================
//  dashboard.js — Volunteer Dashboard (Auth-Protected)
//  NayePankh Foundation Platform
// ============================================================

import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection,
  getDocs,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

let allVolunteers = []; // cache for search filtering

document.addEventListener("DOMContentLoaded", () => {
  initDashboardAuth();

  // ── Logout Button ─────────────────────────────────────────
  const logoutBtn = document.getElementById("logout-btn");
  logoutBtn?.addEventListener("click", async () => {
    try {
      await signOut(auth);
      window.location.href = "index.html";
    } catch (err) {
      console.error("Logout error:", err);
    }
  });

  // ── Search / Filter ───────────────────────────────────────
  const searchInput = document.getElementById("search-input");
  searchInput?.addEventListener("input", () => {
    const term = searchInput.value.toLowerCase().trim();
    const filtered = allVolunteers.filter(v =>
      v.name.toLowerCase().includes(term) ||
      v.areaOfInterest.toLowerCase().includes(term) ||
      v.city.toLowerCase().includes(term)
    );
    renderVolunteers(filtered);
  });
});

// ── Auth Guard ────────────────────────────────────────────
async function initDashboardAuth() {
  try {
    // Wait for Firebase to restore the saved session before redirecting.
    await auth.authStateReady();
  } catch (err) {
    console.error("Auth restore error:", err);
  }

  const user = auth.currentUser;
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  const displayName = user.displayName || user.email.split("@")[0];
  const welcomeEl = document.getElementById("welcome-name");
  if (welcomeEl) welcomeEl.textContent = displayName;

  loadVolunteers();

  // Listen for future auth changes after the initial session has loaded.
  onAuthStateChanged(auth, (nextUser) => {
    if (!nextUser) {
      window.location.href = "login.html";
    }
  });
}

// ── Load Volunteers from Firestore ────────────────────────
async function loadVolunteers() {
  const tableBody = document.getElementById("volunteers-tbody");
  const loadingEl = document.getElementById("table-loading");
  const emptyEl = document.getElementById("table-empty");

  try {
    const q = query(collection(db, "volunteers"), orderBy("submittedAt", "desc"));
    const snapshot = await getDocs(q);

    allVolunteers = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    loadingEl?.classList.add("hidden");

    if (allVolunteers.length === 0) {
      emptyEl?.classList.remove("hidden");
    } else {
      renderVolunteers(allVolunteers);
    }

    // Update count badge
    const countEl = document.getElementById("volunteer-count");
    if (countEl) countEl.textContent = allVolunteers.length;

  } catch (err) {
    console.error("Error loading volunteers:", err);
    if (loadingEl) loadingEl.textContent = "Error loading data. Please ensure Firebase is configured.";
  }
}

// ── Render Volunteer Table ────────────────────────────────
function renderVolunteers(volunteers) {
  const tableBody = document.getElementById("volunteers-tbody");
  if (!tableBody) return;

  tableBody.innerHTML = "";

  if (volunteers.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" class="no-results">No volunteers match your search.</td></tr>`;
    return;
  }

  volunteers.forEach(v => {
    const date = v.submittedAt?.toDate
      ? v.submittedAt.toDate().toLocaleDateString("en-IN", {
          year: "numeric", month: "short", day: "numeric"
        })
      : "—";

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>
        <div class="volunteer-name-cell">
          <div class="avatar-circle">${v.name.charAt(0).toUpperCase()}</div>
          <span>${escapeHtml(v.name)}</span>
        </div>
      </td>
      <td>${escapeHtml(v.city)}</td>
      <td><span class="area-badge area-${v.areaOfInterest.toLowerCase().replace(/\s+/g, '-')}">${escapeHtml(v.areaOfInterest)}</span></td>
      <td><span class="avail-badge">${escapeHtml(v.availability)}</span></td>
      <td>${date}</td>
    `;
    tableBody.appendChild(row);
  });
}

// ── XSS Protection ───────────────────────────────────────
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
