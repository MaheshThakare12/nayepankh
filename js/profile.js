// ============================================================
//  profile.js — User Profile Page Logic
//  NayePankh Foundation Platform
// ============================================================

import { auth, db } from "./firebase-config.js";
import {
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", () => {
  // Auth guard
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }
    loadProfile(user);
  });

  // Logout buttons
  document.getElementById("logout-btn")?.addEventListener("click", doLogout);
  document.getElementById("logout-btn-2")?.addEventListener("click", doLogout);

  // Edit name modal
  document.getElementById("edit-profile-btn")?.addEventListener("click", openEditModal);
  document.getElementById("edit-cancel")?.addEventListener("click", closeEditModal);
  document.getElementById("edit-save")?.addEventListener("click", saveDisplayName);

  // Close modal on backdrop click
  document.getElementById("edit-modal")?.addEventListener("click", (e) => {
    if (e.target.id === "edit-modal") closeEditModal();
  });
});

// ── Load Profile ──────────────────────────────────────────
async function loadProfile(user) {
  try {
    // Firestore user document
    const userDoc = await getDoc(doc(db, "users", user.uid));
    const data = userDoc.exists() ? userDoc.data() : {};

    const displayName =
      data.name || user.displayName || user.email?.split("@")[0] || "Volunteer";
    const role = data.role || "volunteer";
    const isAdmin = role.toLowerCase() === "admin";

    // Avatar initial
    const initial = displayName.charAt(0).toUpperCase();
    setText("profile-avatar", initial);
    setText("profile-name", displayName);
    setText("profile-email", user.email || "—");
    setText("detail-name", displayName);
    setText("detail-email", user.email || "—");
    setText("detail-role", capitalise(role));
    setText("detail-uid", user.uid);
    setText("detail-created", formatDate(data.createdAt));

    // Role badge
    const roleBadge = document.getElementById("profile-role-badge");
    if (roleBadge) roleBadge.textContent = `🌱 ${capitalise(role)}`;

    // Admin extras
    if (isAdmin) {
      document.getElementById("admin-badge")?.classList.remove("hidden");
      document.getElementById("admin-link")?.classList.remove("hidden");
    }

    // Pre-fill edit input
    const editInput = document.getElementById("edit-name-input");
    if (editInput) editInput.value = displayName;

    // Load volunteer submissions
    await loadTimeline(user.uid);

  } catch (err) {
    console.error("Profile load error:", err);
    setText("detail-created", "—");
    setText("applications-count", "—");
    document.getElementById("submissions-timeline").innerHTML =
      `<div class="timeline-empty">⚠️ Could not load data. Check Firebase configuration.</div>`;
  }
}

// ── Load Timeline ─────────────────────────────────────────
async function loadTimeline(userId) {
  const timelineEl = document.getElementById("submissions-timeline");

  try {
    const q = query(
      collection(db, "volunteers"),
      where("userId", "==", userId),
      orderBy("submittedAt", "desc")
    );
    const snapshot = await getDocs(q);
    const submissions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

    // Update stats
    setText("applications-count", String(submissions.length));

    if (submissions.length === 0) {
      setText("last-submission-day", "None");
      setText("latest-area", "—");
      if (timelineEl) timelineEl.innerHTML = `
        <div class="timeline-empty">
          📭 No submissions yet.<br/>
          <a href="volunteer-form.html" style="color:var(--primary);font-weight:600;margin-top:8px;display:inline-block;">
            Submit your first application →
          </a>
        </div>`;
      return;
    }

    // Latest stats
    const latest = submissions[0];
    setText("last-submission-day", formatShort(latest.submittedAt));
    const areaEl = document.getElementById("latest-area");
    if (areaEl) {
      areaEl.textContent = latest.areaOfInterest || "—";
      areaEl.style.fontSize = latest.areaOfInterest?.length > 10 ? "0.78rem" : "1rem";
    }

    // Build timeline
    if (!timelineEl) return;
    timelineEl.innerHTML = submissions
      .map((s, i) => buildTimelineItem(s, i))
      .join("");

  } catch (err) {
    console.error("Timeline load error:", err);
    setText("applications-count", "—");
    if (timelineEl) timelineEl.innerHTML =
      `<div class="timeline-empty">⚠️ Could not load submissions.</div>`;
  }
}

function buildTimelineItem(s, index) {
  const areaColors = {
    "Education":         { bg: "rgba(25,118,210,0.1)", emoji: "📚" },
    "Awareness Campaigns":{ bg: "rgba(249,168,37,0.12)", emoji: "📢" },
    "Community Welfare": { bg: "rgba(76,175,80,0.1)", emoji: "🤝" },
    "Skill Development": { bg: "rgba(156,39,176,0.1)", emoji: "🛠️" },
    "Other":             { bg: "rgba(158,158,158,0.15)", emoji: "✨" }
  };
  const style = areaColors[s.areaOfInterest] || areaColors["Other"];
  const date = formatLong(s.submittedAt);

  return `
    <div class="timeline-item">
      <div class="timeline-dot" style="background:${style.bg};">${style.emoji}</div>
      <div class="timeline-body">
        <strong>${escapeHtml(s.areaOfInterest || "Volunteer Application")}</strong>
        <span>
          📍 ${escapeHtml(s.city || "—")} &nbsp;·&nbsp;
          🕐 ${escapeHtml(s.availability || "—")} &nbsp;·&nbsp;
          📅 ${date}
        </span>
        ${s.message ? `<div style="margin-top:6px;font-size:0.78rem;color:var(--text-muted);font-style:italic;">"${escapeHtml(s.message.slice(0, 100))}${s.message.length > 100 ? '...' : ''}"</div>` : ""}
      </div>
    </div>
  `;
}

// ── Edit Name Modal ───────────────────────────────────────
function openEditModal() {
  const modal = document.getElementById("edit-modal");
  modal?.classList.add("active");
  document.getElementById("edit-name-error")?.classList.remove("show");
  document.getElementById("edit-success-msg").style.display = "none";
}

function closeEditModal() {
  document.getElementById("edit-modal")?.classList.remove("active");
}

async function saveDisplayName() {
  const input = document.getElementById("edit-name-input");
  const errorEl = document.getElementById("edit-name-error");
  const successEl = document.getElementById("edit-success-msg");
  const saveBtn = document.getElementById("edit-save");

  const newName = input?.value.trim();
  if (!newName) {
    if (errorEl) { errorEl.textContent = "Name cannot be empty."; errorEl.classList.add("show"); }
    return;
  }
  errorEl?.classList.remove("show");

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    // Update Firebase Auth display name
    await updateProfile(user, { displayName: newName });

    // Update Firestore user doc
    await updateDoc(doc(db, "users", user.uid), { name: newName });

    // Update UI
    setText("profile-name", newName);
    setText("detail-name", newName);
    const initial = newName.charAt(0).toUpperCase();
    setText("profile-avatar", initial);
    const editInput = document.getElementById("edit-name-input");
    if (editInput) editInput.value = newName;

    successEl.style.display = "block";
    setTimeout(closeEditModal, 1500);

  } catch (err) {
    console.error("Update error:", err);
    if (errorEl) { errorEl.textContent = "Failed to update. Try again."; errorEl.classList.add("show"); }
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "💾 Save";
  }
}

// ── Helpers ───────────────────────────────────────────────
async function doLogout() {
  await signOut(auth);
  window.location.href = "index.html";
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function capitalise(str) {
  if (!str) return "—";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatDate(ts) {
  if (!ts?.toDate) return "—";
  return ts.toDate().toLocaleDateString("en-IN", {
    year: "numeric", month: "long", day: "numeric"
  });
}

function formatShort(ts) {
  if (!ts?.toDate) return "—";
  return ts.toDate().toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatLong(ts) {
  if (!ts?.toDate) return "—";
  return ts.toDate().toLocaleDateString("en-IN", {
    year: "numeric", month: "short", day: "numeric"
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
