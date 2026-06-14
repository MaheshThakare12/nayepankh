// ============================================================
//  chatbot.js — Real AI Chatbot powered by Google Gemini
//  NayePankh Foundation Platform
//
//  ► Uses Google Gemini 2.0 Flash (FREE tier) directly from browser
//  ► Falls back to smart rule-based logic if API key not set
//  ► Session memory for multi-turn conversation
//  ► Works on ALL pages with no backend server needed
// ============================================================

// ─────────────────────────────────────────────────────────────
//  🔑  GEMINI API KEY
//  Get your FREE key at: https://aistudio.google.com/app/apikey
//  Then paste it below (replace "YOUR_GEMINI_API_KEY_HERE")
// ─────────────────────────────────────────────────────────────
const GEMINI_API_KEY = "YOUR_GEMINI_API_KEY_HERE";

const GEMINI_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

// ─────────────────────────────────────────────────────────────
//  NayePankh Foundation — System Context for Gemini
// ─────────────────────────────────────────────────────────────
const SYSTEM_CONTEXT = `You are "NayePankh Assistant", a friendly, helpful AI chatbot for NayePankh Foundation — a registered Indian NGO founded in 2018.

ABOUT THE NGO:
- Name: NayePankh Foundation (meaning "New Wings")
- Founded: 2018 | Location: New Delhi, India
- Mission: Empower underprivileged communities through education, awareness & skill development
- Vision: A society where talent — not circumstance — determines one's future
- Impact: 500+ volunteers, 50+ programs, 10,000+ lives impacted

OUR 4 PROGRAMS:
1. Education Support — Free tutoring, scholarships, learning materials (Class 1–12)
2. Awareness Campaigns — Health, hygiene, gender equality, digital literacy
3. Community Welfare — Food distribution, medical camps, disaster relief
4. Skill Development Workshops — Vocational training, computer literacy, entrepreneurship

CONTACT INFO:
- Email: info@nayepankh.org | Donation: donate@nayepankh.org
- Phone: +91 98765 43210
- Address: Block A, Sector 12, New Delhi — 110001
- Hours: Mon–Fri 9 AM–6 PM, Saturday 10 AM–2 PM IST, Sunday: Closed

VOLUNTEER PROCESS:
1. Fill volunteer-form.html on our website
2. Team reviews in 2–3 business days
3. Orientation + program assignment
4. Digital certificate issued within 7 days after completion

INTERNSHIP:
- Open to students & fresh graduates
- Mention "internship" in volunteer form
- Duration: 1–3 months | Certificate + LOR provided (unpaid)

DONATIONS:
- Contact donate@nayepankh.org or call +91 98765 43210
- Payment modes: Bank transfer, UPI, Cheque
- 80G tax exemption certificate provided

WEBSITE PAGES:
- index.html (home/landing)
- volunteer-form.html (volunteer registration)
- dashboard.html (volunteer list — login required)
- login.html (login/register)
- profile.html (user profile)
- admin.html (admin panel)

RULES FOR YOUR RESPONSES:
- Be warm, friendly, and encouraging 😊
- Use relevant emojis naturally (not excessively)
- Keep responses concise (2–5 lines max unless detailed info is needed)
- Speak naturally — you can understand English AND Hinglish (Hindi-English mix)
- If someone asks something outside NayePankh's scope, gently redirect to what you can help with
- Always end with a follow-up question or offer to help further
- If asked your name: "I'm NayePankh Assistant! 🌱"
- If asked who made you: "I was built for NayePankh Foundation to help people like you!"`;

// ─────────────────────────────────────────────────────────────
//  Conversation History (for multi-turn memory)
// ─────────────────────────────────────────────────────────────
const conversationHistory = [];
const MAX_HISTORY = 10; // keep last 10 turns

// ─────────────────────────────────────────────────────────────
//  Quick Reply Chips
// ─────────────────────────────────────────────────────────────
const QUICK_REPLIES = [
  { label: "🤝 How to Volunteer?", msg: "How can I volunteer with NayePankh?" },
  { label: "📚 Our Programs",      msg: "What programs does NayePankh run?" },
  { label: "📞 Contact Us",        msg: "How can I contact NayePankh?" },
  { label: "🎓 Internship",        msg: "How do I apply for an internship?" },
  { label: "💚 Donate",           msg: "How can I donate to NayePankh?" },
  { label: "📜 Certificate",       msg: "Will I get a certificate for volunteering?" },
];

// ─────────────────────────────────────────────────────────────
//  Enhanced Rule-Based Fallback (used when no API key)
// ─────────────────────────────────────────────────────────────
const FALLBACK_RULES = [
  {
    keywords: ["hello","hi","hey","namaste","hii","hola","greet","good morning","good evening","good afternoon","sup"],
    response: "Hello! 👋 Welcome to NayePankh Foundation! I'm here to help you with volunteering, programs, internships, and more.\n\nWhat would you like to know today? 😊"
  },
  {
    keywords: ["volunteer","join","sign up","register","kaise join","kaise kare volunteer","become a volunteer","volunteering"],
    response: "Volunteering with NayePankh is simple! 🌱\n\n1️⃣ Fill our <a href='volunteer-form.html'>Volunteer Form</a>\n2️⃣ We review your application in 2–3 days\n3️⃣ Orientation + program assignment\n4️⃣ Make a real difference! ❤️\n\nReady? <a href='volunteer-form.html'>Click here to register →</a>"
  },
  {
    keywords: ["programs","what do you do","initiatives","activities","kaam","kya karte","4 programs","projects"],
    response: "We run 4 impactful programs! 🎯\n\n📚 <b>Education Support</b> — tutoring & scholarships\n📢 <b>Awareness Campaigns</b> — health & digital literacy\n🤝 <b>Community Welfare</b> — food, medical aid, disaster relief\n🛠️ <b>Skill Development</b> — vocational & entrepreneurship training\n\nWhich one interests you most? 😊"
  },
  {
    keywords: ["contact","reach","email","phone","number","address","location","helpline","kahan","office"],
    response: "📬 Reach NayePankh Foundation:\n\n✉️ <b>Email:</b> info@nayepankh.org\n📞 <b>Phone:</b> +91 98765 43210\n📍 <b>Address:</b> Block A, Sector 12, New Delhi — 110001\n🕘 <b>Hours:</b> Mon–Fri 9AM–6PM | Sat 10AM–2PM\n\nOr fill the <a href='index.html#contact'>Contact Form</a> on our homepage!"
  },
  {
    keywords: ["internship","intern","intern program","apply internship","student internship","ngo internship"],
    response: "We love having interns! 🎓\n\n<b>How to apply:</b>\n1️⃣ Fill our <a href='volunteer-form.html'>Volunteer Form</a>\n2️⃣ Mention 'internship' in your message\n3️⃣ Our HR will contact you for an interview\n\n📋 Duration: 1–3 months\n🏆 Certificate + LOR provided ✅"
  },
  {
    keywords: ["donat","donation","fund","contribute","paise","financial","money","upi","bank"],
    response: "Thank you for your generous heart! 💚\n\nTo donate to NayePankh:\n📧 Email: donate@nayepankh.org\n📞 Call: +91 98765 43210\n\nWe accept Bank Transfer, UPI & Cheques.\n🧾 80G Tax Exemption Certificate provided!"
  },
  {
    keywords: ["about","history","who","mission","vision","nayepankh kya","foundation","founded","started"],
    response: "🌱 <b>NayePankh Foundation</b> (est. 2018) means 'New Wings'.\n\nWe empower underserved communities through education, awareness & skill development.\n\n🎯 <b>Mission:</b> Equal opportunities for all\n👁️ <b>Vision:</b> Talent, not circumstance, defines the future\n📊 <b>Impact:</b> 500+ volunteers | 50+ programs | 10K+ lives! 🇮🇳"
  },
  {
    keywords: ["hours","timing","open","close","schedule","kab","time","working"],
    response: "⏰ Our working hours:\n\n🕘 <b>Mon–Fri:</b> 9:00 AM – 6:00 PM IST\n🕙 <b>Saturday:</b> 10:00 AM – 2:00 PM IST\n🚫 <b>Sunday:</b> Closed\n\nFor urgent queries, email info@nayepankh.org — we reply within 24 hours! 📧"
  },
  {
    keywords: ["certificate","proof","letter","lor","recommendation","completion","document"],
    response: "Yes! All volunteers receive certificates! 🎉\n\n📜 <b>Volunteer Certificate</b> — after completing your tenure\n🔖 <b>Letter of Recommendation</b> — for internship applicants\n\nIssued digitally within <b>7 days</b> of completion. Fully valid! ✅"
  },
  {
    keywords: ["thanks","thank you","shukriya","dhanyawad","appreciate","helpful","great","awesome"],
    response: "You're most welcome! 😊 It's my pleasure to help.\n\nIs there anything else you'd like to know about NayePankh Foundation? We're always here for you! 💚"
  },
  {
    keywords: ["bye","goodbye","see you","alvida","take care","later","done","nothing else","all done"],
    response: "Goodbye! 👋 Thank you for connecting with NayePankh Foundation.\n\nRemember — every small act of volunteering creates big change! 🌍\n\nVisit us again anytime. Take care! 💚"
  },
  {
    keywords: ["login","sign in","account","register","signup","password","forgot"],
    response: "You can login or create an account at our <a href='login.html'>Login Page</a> 🔐\n\nHaving trouble? Use the 'Forgot Password' link on the login page, or email us at info@nayepankh.org"
  },
  {
    keywords: ["dashboard","volunteer list","see volunteers","view"],
    response: "The <a href='dashboard.html'>Volunteer Dashboard</a> shows all registered volunteers. 📊\n\n🔒 You need to be logged in to access it.\n\n<a href='login.html'>Login here →</a>"
  }
];

// ─────────────────────────────────────────────────────────────
//  Gemini API Call
// ─────────────────────────────────────────────────────────────
async function callGeminiAPI(userMessage) {
  // Build conversation turns
  const turns = conversationHistory.map(m => ({
    role: m.role,
    parts: [{ text: m.text }]
  }));

  const payload = {
    system_instruction: {
      parts: [{ text: SYSTEM_CONTEXT }]
    },
    contents: [
      ...turns,
      { role: "user", parts: [{ text: userMessage }] }
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 400,
      topP: 0.9
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT",       threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH",      threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT",threshold: "BLOCK_NONE" }
    ]
  };

  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000) // 12s timeout
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini");

  return text.trim();
}

// ─────────────────────────────────────────────────────────────
//  Smart Fallback
// ─────────────────────────────────────────────────────────────
function getRuleResponse(text) {
  const norm = text.toLowerCase().trim();
  for (const rule of FALLBACK_RULES) {
    if (rule.keywords.some(kw => norm.includes(kw))) {
      return rule.response;
    }
  }
  return "I'm not sure about that. 🤔 Try asking about <b>volunteering</b>, our <b>programs</b>, <b>internships</b>, or <b>donations</b>!\n\nOr reach us at <b>info@nayepankh.org</b> 😊";
}

// ─────────────────────────────────────────────────────────────
//  Session ID (for multi-session isolation)
// ─────────────────────────────────────────────────────────────
function getSessionId() {
  let id = sessionStorage.getItem("np_chat_session");
  if (!id) {
    id = "s_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
    sessionStorage.setItem("np_chat_session", id);
  }
  return id;
}

// ─────────────────────────────────────────────────────────────
//  Text → safe HTML formatter
// ─────────────────────────────────────────────────────────────
function formatResponse(text) {
  return text
    // Bold **text** or __text__
    .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>")
    .replace(/__(.*?)__/g, "<b>$1</b>")
    // Newlines → <br>
    .replace(/\n/g, "<br>")
    // Keep existing HTML links intact
    .replace(/href='([^']+)'/g, "href='$1' target='_self'");
}

// ─────────────────────────────────────────────────────────────
//  setup() — Called by main.js AFTER chatbot HTML is injected
//  Exported so main.js can import and call it dynamically.
// ─────────────────────────────────────────────────────────────
export function setup() {
  const input        = document.getElementById("chatbot-input");
  const sendBtn      = document.getElementById("chatbot-send");
  const msgContainer = document.getElementById("chatbot-messages");

  // Guard: elements must exist (injected by main.js's initChatbot)
  if (!input || !sendBtn || !msgContainer) {
    console.warn("[Chatbot] DOM elements not found — setup aborted.");
    return;
  }

  // Prevent double-wiring if called more than once
  if (sendBtn.dataset.chatbotReady === "true") return;
  sendBtn.dataset.chatbotReady = "true";

  // ── Detect real Gemini AI or smart fallback ───────────────
  const isRealAI =
    GEMINI_API_KEY !== "YOUR_GEMINI_API_KEY_HERE" &&
    GEMINI_API_KEY.length > 10;

  // Update status indicator in header
  const statusEl = document.querySelector(".chatbot-status");
  if (statusEl) {
    statusEl.textContent = isRealAI ? "● AI Powered" : "● Smart Assistant";
  }

  // Show quick reply chips on first open
  renderQuickReplies();

  // ── Send Message Handler ──────────────────────────────────
  async function handleSend() {
    const text = input.value.trim();
    if (!text) return;

    document.getElementById("quick-replies-row")?.remove();

    appendMessage(text, "user");
    input.value = "";
    input.disabled = true;
    sendBtn.disabled = true;
    showTyping();

    try {
      let botReply;

      if (isRealAI) {
        // ── Real Google Gemini AI ───────────────────────────
        botReply = await callGeminiAPI(text);
        conversationHistory.push({ role: "user",  text });
        conversationHistory.push({ role: "model", text: botReply });
        while (conversationHistory.length > MAX_HISTORY * 2) {
          conversationHistory.splice(0, 2);
        }
      } else {
        // ── Smart Rule-Based Fallback ───────────────────────
        await new Promise(r => setTimeout(r, 650));
        botReply = getRuleResponse(text);
      }

      removeTyping();
      appendMessage(formatResponse(botReply), "bot");

    } catch (err) {
      removeTyping();
      console.warn("[Chatbot] Error:", err.message);
      appendMessage(formatResponse(getRuleResponse(text)), "bot");
    } finally {
      input.disabled = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  sendBtn.addEventListener("click", handleSend);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) handleSend();
  });

  // ── Append Message Bubble ─────────────────────────────────
  function appendMessage(html, sender) {
    const wrap = document.createElement("div");
    wrap.className = "msg-wrap " + (sender === "user" ? "msg-wrap-user" : "msg-wrap-bot");

    if (sender === "bot") {
      wrap.innerHTML = `
        <div class="bot-avatar-sm">🌱</div>
        <div class="bot-message"><span>${html}</span></div>`;
    } else {
      wrap.innerHTML = `<div class="user-message"><span>${html}</span></div>`;
    }

    msgContainer.appendChild(wrap);
    msgContainer.scrollTo({ top: msgContainer.scrollHeight, behavior: "smooth" });
  }

  // ── Typing Indicator ──────────────────────────────────────
  function showTyping() {
    if (document.getElementById("typing-indicator")) return;
    const t = document.createElement("div");
    t.className = "msg-wrap msg-wrap-bot";
    t.id = "typing-indicator";
    t.innerHTML = `
      <div class="bot-avatar-sm">🌱</div>
      <div class="bot-message typing-indicator">
        <span><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>
      </div>`;
    msgContainer.appendChild(t);
    msgContainer.scrollTo({ top: msgContainer.scrollHeight, behavior: "smooth" });
  }

  function removeTyping() {
    document.getElementById("typing-indicator")?.remove();
  }

  // ── Quick Reply Chips ─────────────────────────────────────
  function renderQuickReplies() {
    if (document.getElementById("quick-replies-row")) return;

    const row = document.createElement("div");
    row.id = "quick-replies-row";
    row.className = "quick-replies-row";

    QUICK_REPLIES.forEach(chip => {
      const btn = document.createElement("button");
      btn.className = "chip-btn";
      btn.textContent = chip.label;
      btn.addEventListener("click", () => {
        row.remove();
        input.value = chip.msg;
        handleSend();
      });
      row.appendChild(btn);
    });

    msgContainer.appendChild(row);
    msgContainer.scrollTo({ top: msgContainer.scrollHeight, behavior: "smooth" });
  }

  // Expose globally so wireChatbot's clear button can re-render chips
  window._chatRenderChips = renderQuickReplies;
}
