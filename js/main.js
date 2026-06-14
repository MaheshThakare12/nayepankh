// ============================================================
//  main.js — Navbar, Dark Mode, Scroll Animations
//  NayePankh Foundation Platform
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  initNavbar();
  initDarkMode();
  initAuthNav();
  initScrollAnimations();
  initCounters();
  initChatbot();
});

// ─────────────────────────────────────────────
//  NAVBAR — Sticky + Mobile Hamburger Menu
// ─────────────────────────────────────────────
function initNavbar() {
  const navbar = document.getElementById("navbar");
  const hamburger = document.getElementById("hamburger");
  const navMenu = document.getElementById("nav-menu");

  // Sticky class on scroll
  window.addEventListener("scroll", () => {
    if (window.scrollY > 60) {
      navbar?.classList.add("scrolled");
    } else {
      navbar?.classList.remove("scrolled");
    }
  });

  // Hamburger toggle
  hamburger?.addEventListener("click", () => {
    navMenu?.classList.toggle("open");
    hamburger.classList.toggle("active");
  });

  // Close menu on nav link click (mobile)
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
      navMenu?.classList.remove("open");
      hamburger?.classList.remove("active");
    });
  });
}

// ─────────────────────────────────────────────
//  DARK MODE — Toggle + localStorage Persistence
// ─────────────────────────────────────────────
function initDarkMode() {
  const toggle = document.getElementById("dark-mode-toggle");
  const body = document.body;

  // Load preference from localStorage
  const savedTheme = localStorage.getItem("nayepankh-theme");
  if (savedTheme === "dark") {
    body.classList.add("dark-mode");
    if (toggle) toggle.checked = true;
  }

  // Toggle on click
  toggle?.addEventListener("change", () => {
    if (toggle.checked) {
      body.classList.add("dark-mode");
      localStorage.setItem("nayepankh-theme", "dark");
    } else {
      body.classList.remove("dark-mode");
      localStorage.setItem("nayepankh-theme", "light");
    }
  });
}

// ─────────────────────────────────────────────
//  AUTH NAV — Reflect logged-in state in navbar
// ─────────────────────────────────────────────
async function initAuthNav() {
  const loginLink = document.querySelector('a[href="login.html"]');
  const dashboardLink = document.querySelector('a[href="dashboard.html"]');
  const navRight = document.querySelector(".nav-right");

  let auth;
  let onAuthStateChanged;
  let signOut;

  try {
    const firebaseConfig = await import("./firebase-config.js");
    const firebaseAuth = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js");
    auth = firebaseConfig.auth;
    onAuthStateChanged = firebaseAuth.onAuthStateChanged;
    signOut = firebaseAuth.signOut;
  } catch (err) {
    console.warn("Auth navigation unavailable. Continuing without auth-aware navbar.", err);
    return;
  }

  onAuthStateChanged(auth, (user) => {
    const existingProfile = document.getElementById("nav-profile-chip");
    existingProfile?.remove();

    if (user) {
      if (navRight) {
        const name = user.displayName || user.email?.split("@")[0] || "Volunteer";
        const initial = name.charAt(0).toUpperCase();
        const profileHTML = `
          <a href="profile.html" id="nav-profile-chip" class="nav-profile-chip" aria-label="Open your profile">
            <span class="nav-profile-avatar">${initial}</span>
            <span class="nav-profile-text">
              <strong>${escapeHtml(name)}</strong>
              <small>Profile</small>
            </span>
          </a>
        `;
        navRight.insertAdjacentHTML("afterbegin", profileHTML);
      }

      if (!loginLink) return;

      loginLink.textContent = "Logout";
      loginLink.href = "#";
      loginLink.onclick = async (e) => {
        e.preventDefault();
        try {
          await signOut(auth);
          window.location.href = "index.html";
        } catch (err) {
          console.error("Logout error:", err);
        }
      };
    } else {
      if (!loginLink) return;
      loginLink.textContent = "Login";
      loginLink.href = "login.html";
      loginLink.onclick = null;
    }
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ─────────────────────────────────────────────
//  SCROLL ANIMATIONS — Intersection Observer
// ─────────────────────────────────────────────
function initScrollAnimations() {
  const animatedElements = document.querySelectorAll(
    ".section-animate, .card-animate, .stat-item, .testimonial-card, .program-card"
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target); // animate once
        }
      });
    },
    { threshold: 0.1 }
  );

  animatedElements.forEach(el => observer.observe(el));
}

// ─────────────────────────────────────────────
//  ANIMATED COUNTERS — Stats Section
// ─────────────────────────────────────────────
function initCounters() {
  const counters = document.querySelectorAll(".counter");

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach(counter => counterObserver.observe(counter));
}

function animateCounter(el) {
  const target = parseInt(el.getAttribute("data-target"), 10);
  const duration = 2000; // ms
  const step = target / (duration / 16);
  let current = 0;

  const update = () => {
    current += step;
    if (current < target) {
      el.textContent = Math.floor(current).toLocaleString();
      requestAnimationFrame(update);
    } else {
      el.textContent = target.toLocaleString();
    }
  };

  requestAnimationFrame(update);
}

// ─────────────────────────────────────────────
//  AI CHATBOT WIDGET
// ─────────────────────────────────────────────
function initChatbot() {
  // Inject chatbot HTML if not already present
  if (!document.getElementById("chatbot-container")) {
    const chatbotHTML = `
      <div id="chatbot-container">
        <!-- Toggle Button with notification dot -->
        <button id="chatbot-toggle" aria-label="Open NayePankh AI Assistant">
          <span class="chat-icon">💬</span>
          <span class="close-icon hidden">✕</span>
          <span class="chat-notif-dot"></span>
        </button>

        <!-- Chat Window -->
        <div id="chatbot-window" class="chatbot-hidden" role="dialog" aria-label="NayePankh AI Chat">
          <!-- Header -->
          <div class="chatbot-header">
            <div class="chatbot-header-info">
              <div class="chatbot-avatar">🌱</div>
              <div>
                <div class="chatbot-name">
                  NayePankh Assistant
                  <span class="ai-badge">AI</span>
                </div>
                <div class="chatbot-status">● Smart Assistant</div>
              </div>
            </div>
            <div class="chatbot-header-actions">
              <button id="chatbot-clear" title="Clear chat" aria-label="Clear conversation">🗑️</button>
              <button id="chatbot-close" aria-label="Close chat">✕</button>
            </div>
          </div>

          <!-- Messages Area -->
          <div id="chatbot-messages" class="chatbot-messages">
            <div class="msg-wrap msg-wrap-bot">
              <div class="bot-avatar-sm">🌱</div>
              <div class="bot-message">
                <span>Hi there! 👋 I'm <b>NayePankh Assistant</b> — your guide to everything about NayePankh Foundation.<br><br>Ask me about <b>volunteering</b>, <b>programs</b>, <b>internships</b>, or anything else!</span>
              </div>
            </div>
          </div>

          <!-- Input Area -->
          <div class="chatbot-input-area">
            <input
              type="text"
              id="chatbot-input"
              placeholder="Ask me anything..."
              autocomplete="off"
              maxlength="300"
              aria-label="Type your message"
            />
            <button id="chatbot-send" aria-label="Send message" title="Send">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>

          <!-- Powered by -->
          <div class="chatbot-footer">Powered by Gemini AI · NayePankh Foundation</div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", chatbotHTML);
  }

  wireChatbot();

  // ── Dynamically load chatbot AI logic AFTER HTML is in DOM ──
  // This is the key fix: chatbot.js's setup() needs the injected
  // elements to exist, so we import it here (post-injection).
  import("./chatbot.js")
    .then(mod => mod.setup())
    .catch(err => console.warn("[Chatbot] Could not load chatbot.js:", err));
}


function wireChatbot() {
  const toggle   = document.getElementById("chatbot-toggle");
  const closeBtn = document.getElementById("chatbot-close");
  const clearBtn = document.getElementById("chatbot-clear");
  const win      = document.getElementById("chatbot-window");
  const chatIcon  = toggle?.querySelector(".chat-icon");
  const closeIcon = toggle?.querySelector(".close-icon");
  const notifDot  = toggle?.querySelector(".chat-notif-dot");

  function openChat() {
    win?.classList.remove("chatbot-hidden");
    win?.classList.add("chatbot-visible");
    chatIcon?.classList.add("hidden");
    closeIcon?.classList.remove("hidden");
    if (notifDot) notifDot.style.display = "none";
    // Focus input
    setTimeout(() => document.getElementById("chatbot-input")?.focus(), 300);
  }

  function closeChat() {
    win?.classList.add("chatbot-hidden");
    win?.classList.remove("chatbot-visible");
    chatIcon?.classList.remove("hidden");
    closeIcon?.classList.add("hidden");
  }

  function clearChat() {
    const msgs = document.getElementById("chatbot-messages");
    if (!msgs) return;
    msgs.innerHTML = `
      <div class="msg-wrap msg-wrap-bot">
        <div class="bot-avatar-sm">🌱</div>
        <div class="bot-message">
          <span>Chat cleared! 🌿 How can I help you today?</span>
        </div>
      </div>`;
    // Re-render quick reply chips
    window._chatRenderChips?.();
  }

  toggle?.addEventListener("click", () => {
    if (win?.classList.contains("chatbot-hidden")) openChat();
    else closeChat();
  });

  closeBtn?.addEventListener("click", closeChat);
  clearBtn?.addEventListener("click", clearChat);

  // Show notification dot briefly to attract attention
  if (notifDot) {
    setTimeout(() => { notifDot.style.display = "block"; }, 2000);
    setTimeout(() => { notifDot.style.display = "none";  }, 8000);
  }
}

// ─────────────────────────────────────────────
//  CONTACT FORM — UI feedback (no backend)
// ─────────────────────────────────────────────
const contactForm = document.getElementById("contact-form");
contactForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const successEl = document.getElementById("contact-success");
  if (successEl) {
    successEl.classList.add("show");
    setTimeout(() => successEl.classList.remove("show"), 4000);
  }
  contactForm.reset();
});
