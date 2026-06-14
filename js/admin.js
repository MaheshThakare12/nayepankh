// ============================================================
//  admin.js — Admin Dashboard (Role-Protected)
//  NayePankh Foundation Platform
// ============================================================

import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection,
  getDocs,
  doc,
  deleteDoc,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

let allVolunteers = [];
let allUsers = [];

document.addEventListener("DOMContentLoaded", () => {
  // ── Admin Auth Guard ──────────────────────────────────────
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    // Check Firestore role
    try {
      const { getDoc } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
      const userDoc = await getDoc(doc(db, "users", user.uid));

      if (!userDoc.exists() || userDoc.data().role !== "admin") {
        // Not an admin
        document.getElementById("admin-access-denied")?.classList.remove("hidden");
        document.getElementById("admin-content")?.classList.add("hidden");
        return;
      }

      // Show admin content
      document.getElementById("admin-access-denied")?.classList.add("hidden");
      document.getElementById("admin-content")?.classList.remove("hidden");

      const adminNameEl = document.getElementById("admin-name");
      if (adminNameEl) adminNameEl.textContent = user.displayName || user.email;

      await Promise.all([loadVolunteers(), loadUsers()]);
      updateSummaryCards();

    } catch (err) {
      console.error("Role check error:", err);
    }
  });

  // ── Logout ────────────────────────────────────────────────
  document.getElementById("logout-btn")?.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "index.html";
  });

  // ── Search ────────────────────────────────────────────────
  document.getElementById("admin-search")?.addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase().trim();
    const filtered = allVolunteers.filter(v =>
      v.name.toLowerCase().includes(term) ||
      v.city.toLowerCase().includes(term) ||
      v.areaOfInterest.toLowerCase().includes(term)
    );
    renderAdminTable(filtered);
  });

  // ── CSV Export ────────────────────────────────────────────
  document.getElementById("export-csv")?.addEventListener("click", exportToCSV);
});

// ── Load Volunteers ───────────────────────────────────────
async function loadVolunteers() {
  try {
    const q = query(collection(db, "volunteers"), orderBy("submittedAt", "desc"));
    const snapshot = await getDocs(q);
    allVolunteers = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAdminTable(allVolunteers);
  } catch (err) {
    console.error("Error loading volunteers:", err);
    document.getElementById("admin-table-loading").textContent =
      "Error loading data. Ensure Firebase is configured.";
  }
}

// ── Load Users ────────────────────────────────────────────
async function loadUsers() {
  try {
    const snapshot = await getDocs(collection(db, "users"));
    allUsers = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("Error loading users:", err);
  }
}

// ── Summary Cards ─────────────────────────────────────────
function updateSummaryCards() {
  // Total volunteers
  const totalVolEl = document.getElementById("total-volunteers");
  if (totalVolEl) totalVolEl.textContent = allVolunteers.length;

  // Total users
  const totalUsersEl = document.getElementById("total-users");
  if (totalUsersEl) totalUsersEl.textContent = allUsers.length;

  // Breakdown by area
  const areaCounts = {};
  allVolunteers.forEach(v => {
    areaCounts[v.areaOfInterest] = (areaCounts[v.areaOfInterest] || 0) + 1;
  });

  const breakdownEl = document.getElementById("area-breakdown");
  if (breakdownEl) {
    breakdownEl.innerHTML = Object.entries(areaCounts)
      .map(([area, count]) => `
        <div class="area-stat-item">
          <span>${area}</span>
          <span class="area-count">${count}</span>
        </div>
      `)
      .join("") || "<p>No data yet.</p>";
  }
}

// ── Render Admin Table ────────────────────────────────────
function renderAdminTable(volunteers) {
  const tbody = document.getElementById("admin-tbody");
  const loadingEl = document.getElementById("admin-table-loading");
  if (!tbody) return;

  if (loadingEl) loadingEl.classList.add("hidden");
  tbody.innerHTML = "";

  if (volunteers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="no-results">No volunteers found.</td></tr>`;
    return;
  }

  volunteers.forEach(v => {
    const date = v.submittedAt?.toDate
      ? v.submittedAt.toDate().toLocaleDateString("en-IN")
      : "—";

    const row = document.createElement("tr");
    row.setAttribute("data-id", v.id);
    row.innerHTML = `
      <td>${escapeHtml(v.name)}</td>
      <td>${escapeHtml(v.email)}</td>
      <td>${escapeHtml(v.phone)}</td>
      <td>${escapeHtml(v.city)}</td>
      <td><span class="area-badge">${escapeHtml(v.areaOfInterest)}</span></td>
      <td>${escapeHtml(v.availability)}</td>
      <td>${date}</td>
      <td>
        <button class="delete-btn" data-id="${v.id}" data-name="${escapeHtml(v.name)}">
          🗑️ Delete
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });

  // Attach delete listeners
  tbody.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => confirmDelete(btn.dataset.id, btn.dataset.name));
  });
}

// ── Delete Volunteer ──────────────────────────────────────
function confirmDelete(id, name) {
  const modal = document.getElementById("confirm-modal");
  const confirmMsg = document.getElementById("confirm-message");
  const confirmYes = document.getElementById("confirm-yes");
  const confirmNo = document.getElementById("confirm-no");

  if (confirmMsg) confirmMsg.textContent = `Are you sure you want to delete "${name}"? This cannot be undone.`;

  modal?.classList.add("active");

  function onYes() {
    deleteVolunteer(id);
    modal.classList.remove("active");
    cleanup();
  }

  function onNo() {
    modal?.classList.remove("active");
    cleanup();
  }

  function cleanup() {
    confirmYes.removeEventListener("click", onYes);
    confirmNo.removeEventListener("click", onNo);
  }

  confirmYes?.addEventListener("click", onYes);
  confirmNo?.addEventListener("click", onNo);
}

async function deleteVolunteer(id) {
  try {
    await deleteDoc(doc(db, "volunteers", id));
    allVolunteers = allVolunteers.filter(v => v.id !== id);
    renderAdminTable(allVolunteers);
    updateSummaryCards();
    showToast("Volunteer deleted successfully.");
  } catch (err) {
    console.error("Delete error:", err);
    showToast("Error deleting volunteer.", "error");
  }
}

// ── CSV Export ────────────────────────────────────────────
function exportToCSV() {
  if (allVolunteers.length === 0) {
    showToast("No data to export.", "error");
    return;
  }

  const headers = ["Name", "Email", "Phone", "City", "Area of Interest", "Availability", "Submitted Date"];
  const rows = allVolunteers.map(v => {
    const date = v.submittedAt?.toDate
      ? v.submittedAt.toDate().toLocaleDateString("en-IN")
      : "";
    return [
      v.name, v.email, v.phone, v.city, v.areaOfInterest, v.availability, date
    ].map(cell => `"${(cell || "").replace(/"/g, '""')}"`);
  });

  const csvContent = [headers, ...rows].map(r => r.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nayepankh_volunteers_${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("CSV downloaded successfully!");
}

// ── Toast Notification ────────────────────────────────────
function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove("show"), 3500);
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
