# 🌱 NayePankh Foundation — Volunteer & Community Platform

A complete, production-ready multi-page web application for **NayePankh Foundation NGO**, built with HTML5, CSS3, Vanilla JavaScript, and Firebase (Authentication + Firestore). Deployable on GitHub Pages.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🏠 Landing Page | Hero, About, Programs, Testimonials, Contact sections |
| 🔐 Authentication | Firebase Email/Password Login & Register |
| 📝 Volunteer Form | Full form with validation → Firestore submission |
| 📊 Dashboard | Auth-protected volunteer directory with search |
| 🛡️ Admin Panel | Role-restricted CRUD operations + CSV export |
| 🤖 AI Chatbot | Rule-based widget on all pages |
| 🌙 Dark Mode | System-wide toggle with localStorage persistence |
| 📱 Responsive | Mobile-ready at 768px and 480px breakpoints |
| ✨ Animations | Scroll-triggered with Intersection Observer API |

---

## 📁 Project Structure

```
nayepankh-platform/
├── index.html              ← Landing page
├── login.html              ← Login / Register
├── volunteer-form.html     ← Volunteer registration form
├── dashboard.html          ← Volunteer list (auth-protected)
├── admin.html              ← Admin CRUD dashboard
├── css/
│   ├── style.css           ← Main styles + components
│   └── dark-mode.css       ← Dark theme overrides
├── js/
│   ├── firebase-config.js  ← Firebase initialization (paste keys here)
│   ├── auth.js             ← Login/Register/ForgotPassword logic
│   ├── volunteer.js        ← Form submission to Firestore
│   ├── dashboard.js        ← Fetch & display volunteers
│   ├── admin.js            ← Admin CRUD + CSV export
│   ├── chatbot.js          ← Rule-based chatbot responses
│   └── main.js             ← Navbar, dark mode, animations
├── assets/                 ← (Add images/icons here)
└── README.md
```

---

## 🔥 Firebase Setup (Step-by-Step)

### Step 1 — Create Firebase Project
1. Go to [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Click **"Add Project"** → give it a name → Continue
3. Disable Google Analytics (optional) → **Create Project**

### Step 2 — Enable Email/Password Authentication
1. In your Firebase project, go to **Authentication** → **Sign-in method**
2. Click **Email/Password** → Toggle **Enable** → Save

### Step 3 — Create Firestore Database
1. Go to **Firestore Database** → **Create Database**
2. Select **"Start in test mode"** (for development)
3. Choose your region → Done

> ⚠️ **Security:** Before going live, update Firestore Rules to restrict access properly.

### Step 4 — Register Web App & Get Config Keys
1. Go to **Project Settings** (gear icon ⚙️) → **General**
2. Under **"Your apps"**, click the **`</>`** (Web) icon
3. Register app with a nickname
4. Copy the `firebaseConfig` object shown

### Step 5 — Paste Config into the Project
Open `js/firebase-config.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...your-actual-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

---

## 👑 Creating an Admin User

Admin access requires manually setting a user's role to `"admin"` in Firestore:

1. Register a new account through `login.html`
2. Go to **Firebase Console → Firestore Database**
3. Navigate to the `users` collection
4. Find your user document (it uses the Firebase Auth UID as the document ID)
5. Click **Edit** → change `role` field from `"volunteer"` → `"admin"`
6. **Save**

Now that user can access `admin.html` with full CRUD capabilities.

---

## 🚀 Deploying to GitHub Pages

### Prerequisites
- A GitHub account
- Git installed locally

### Steps

```bash
# 1. Create a new GitHub repository (e.g., "nayepankh-platform")

# 2. Initialize git in your project folder
git init
git add .
git commit -m "Initial commit: NayePankh Foundation Platform"

# 3. Add GitHub remote (replace with your actual repo URL)
git remote add origin https://github.com/YOUR_USERNAME/nayepankh-platform.git

# 4. Push to GitHub
git branch -M main
git push -u origin main
```

Then in your GitHub repository:
1. Go to **Settings** → **Pages**
2. Under **Source**, select **"Deploy from a branch"**
3. Branch: `main` | Folder: `/ (root)` → **Save**
4. Your site will be live at: `https://YOUR_USERNAME.github.io/nayepankh-platform`

> 💡 **Note:** Since this uses ES Modules (`type="module"`), you must serve via HTTPS (GitHub Pages does this automatically). Do NOT open HTML files directly from the filesystem — use a local dev server.

### Local Development Server
```bash
# Using VS Code Live Server extension (recommended)
# OR using npx:
npx -y serve .
# Opens at http://localhost:3000
```

---

## 🗄️ Firestore Database Collections

### `users` collection
| Field | Type | Description |
|---|---|---|
| `name` | string | User's display name |
| `email` | string | User's email address |
| `role` | string | `"volunteer"` or `"admin"` |
| `createdAt` | timestamp | Registration timestamp |

### `volunteers` collection
| Field | Type | Description |
|---|---|---|
| `name` | string | Volunteer's full name |
| `email` | string | Contact email |
| `phone` | string | 10-digit phone number |
| `age` | number | Volunteer's age |
| `city` | string | City of residence |
| `areaOfInterest` | string | Selected program area |
| `availability` | string | Weekdays / Weekends / Both |
| `message` | string | Motivational message (optional) |
| `userId` | string | Auth UID if logged in, else null |
| `submittedAt` | timestamp | Form submission time |

---

## 🔒 Recommended Firestore Security Rules (Production)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users can only read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      allow read: if request.auth != null && 
                     get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Volunteers: any authenticated user can read/create; only admins can delete
    match /volunteers/{volId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow delete: if request.auth != null && 
                       get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

---

## 🤖 Chatbot Keywords Reference

The chatbot supports these keyword triggers:

| Keywords | Response |
|---|---|
| volunteer, join, register | How to volunteer + link to form |
| programs, what do you do | List of 4 programs |
| contact, reach, email, phone | Contact details |
| internship, intern | Internship process |
| hours, timing, schedule | Working hours |
| donate, donation | Donation process |
| about, mission, vision | Foundation overview |
| certificate | Certificate/LOR info |

---

## 🎨 Design System

| Token | Value |
|---|---|
| Primary Green | `#2E7D32` |
| Secondary Green | `#81C784` |
| Accent Cream | `#FFF8E1` |
| Dark BG | `#121212` |
| Dark Card | `#1E1E1E` |
| Font | Poppins (Google Fonts) |

---

## 🛠️ Tech Stack

- **HTML5** — Semantic structure
- **CSS3** — Grid, Flexbox, custom properties, animations
- **Vanilla JavaScript** — ES Modules, async/await
- **Firebase 10.x SDK** — Auth + Firestore (CDN via `gstatic.com`)
- **Intersection Observer API** — Scroll animations
- **No Build Tools Required** — Works directly with Live Server or GitHub Pages

---

## 📞 Support

For issues or feature requests, please contact:
- 📧 **info@nayepankh.org**
- 📍 **NayePankh Foundation, New Delhi, India**

---

*© 2026 NayePankh Foundation. All Rights Reserved.*
