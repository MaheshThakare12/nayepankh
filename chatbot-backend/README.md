# 🤖 NayePankh ML Chatbot Backend

A Machine Learning-powered chatbot backend for **NayePankh Foundation**, built with **Python, Flask, and scikit-learn**. Uses **TF-IDF + LinearSVC** for intent classification with English & Hinglish support.

---

## 📁 File Structure

```
chatbot-backend/
├── app.py              ← Flask REST API server
├── train_model.py      ← ML training script
├── intents.json        ← Training data (11 intents, 150+ patterns)
├── model/
│   ├── chatbot_model.pkl   ← Saved classifier (auto-generated)
│   └── vectorizer.pkl      ← Saved TF-IDF vectorizer (auto-generated)
├── requirements.txt    ← Python dependencies
└── README.md
```

---

## ⚙️ Setup & Installation

### Step 1 — Install Python Dependencies

```bash
cd chatbot-backend
pip install -r requirements.txt
```

> Requires **Python 3.8+**. Using a virtual environment is recommended:
> ```bash
> python -m venv venv
> venv\Scripts\activate      # Windows
> source venv/bin/activate   # Mac/Linux
> pip install -r requirements.txt
> ```

---

## 🏋️ Train the Model

Run this **once** (or whenever you update `intents.json`):

```bash
python train_model.py
```

**Expected output:**
```
=====================================================
  NayePankh Chatbot — Model Training
=====================================================

✅ Loaded 165 training patterns across 11 intents.

   Training samples : 132
   Testing  samples : 33

📊 Training LinearSVC classifier...

🎯 Training complete!
   Test Accuracy : 95.0%

📋 Classification Report:
              precision    recall  f1-score   support
    greeting       1.00      1.00      1.00         3
   volunteer       1.00      1.00      1.00         3
    programs       1.00      0.67      0.80         3
     ...

💾 Model saved      → model/chatbot_model.pkl
💾 Vectorizer saved → model/vectorizer.pkl

✅ Training complete! Run 'python app.py' to start the chatbot server.
```

---

## 🚀 Run the Server

```bash
python app.py
```

Server starts at: **http://localhost:5000**

```
INFO 🌱 NayePankh Chatbot API starting...
INFO    POST /chat        → Chatbot response
INFO    GET  /health      → Health check
INFO    GET  /intents     → List all intents
INFO    Server running at http://0.0.0.0:5000
```

---

## 📡 API Reference

### `GET /health`
Health check — verify the server and model are running.

```bash
curl http://localhost:5000/health
```

**Response:**
```json
{
  "status": "ok",
  "model_loaded": true,
  "intents_count": 11,
  "timestamp": "2026-06-14T15:00:00+00:00"
}
```

---

### `POST /chat`
Send a user message and receive an ML-predicted chatbot reply.

**Request:**
```bash
curl -X POST http://localhost:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "how to volunteer", "session_id": "user123"}'
```

**Response:**
```json
{
  "response": "To volunteer with us, follow these steps: ...",
  "intent": "volunteer",
  "confidence": 0.9231,
  "session_id": "user123",
  "context": [
    {"role": "user", "text": "how to volunteer", "timestamp": "..."},
    {"role": "bot",  "text": "To volunteer...",  "timestamp": "..."}
  ]
}
```

**Fields:**
| Field | Type | Description |
|---|---|---|
| `message` | string | **Required.** User input text |
| `session_id` | string | Optional. Unique session identifier for memory |

---

### `GET /intents`
Lists all intent tags (debug/inspection).

```bash
curl http://localhost:5000/intents
```

---

### `GET /session/<session_id>`
Retrieve the last 5 messages for a session.

```bash
curl http://localhost:5000/session/user123
```

---

### `DELETE /session/<session_id>`
Clear session memory.

```bash
curl -X DELETE http://localhost:5000/session/user123
```

---

## 🧪 Testing with Postman

1. Open Postman → Create new **POST** request
2. URL: `http://localhost:5000/chat`
3. Body → **raw** → **JSON**:
```json
{
  "message": "volunteer kaise kare",
  "session_id": "test-session-001"
}
```
4. Send → check `intent`, `confidence`, and `response`

**Sample test queries:**
| Input | Expected Intent |
|---|---|
| "hello" | greeting |
| "how to volunteer" | volunteer |
| "kya programs hain" | programs |
| "phone number kya hai" | contact |
| "internship chahiye" | internship |
| "donate kaise kare" | donation |
| "NayePankh ke baare mein batao" | about |
| "kab open rehte ho" | working_hours |
| "certificate milega" | certificate |
| "thanks" | thanks |
| "bye" | goodbye |
| "fsdlkfj" | fallback |

---

## 🌐 Updating the Frontend API URL

After deploying the backend (see below), open `js/chatbot.js` and update:

```javascript
// Line 14 — change this to your deployed backend URL
const CHATBOT_API_URL = "https://your-app-name.onrender.com";
```

---

## ☁️ Deploying to Render.com (Free Tier)

> GitHub Pages can only host static files. The Python backend needs a separate hosting service.

### Step 1 — Create a `Procfile` (optional for Render)
Render auto-detects Flask apps. Just make sure `app.py` is in the root.

### Step 2 — Push to GitHub
```bash
git init
git add .
git commit -m "Add NayePankh ML chatbot backend"
git remote add origin https://github.com/YOUR_USERNAME/nayepankh-chatbot.git
git push -u origin main
```

### Step 3 — Deploy on Render
1. Go to [https://render.com](https://render.com) → Sign up (free)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repo
4. Configure:
   - **Build Command:** `pip install -r requirements.txt && python train_model.py`
   - **Start Command:** `python app.py`
   - **Runtime:** Python 3
5. Click **"Create Web Service"**
6. Copy your deployment URL (e.g., `https://nayepankh-chatbot.onrender.com`)

### Step 4 — Update Frontend
Update `CHATBOT_API_URL` in `js/chatbot.js` with your Render URL.

> ⚠️ **Free tier note:** Render free instances sleep after 15 minutes of inactivity. First message after sleep may take 30-60 seconds. Upgrade to a paid plan for always-on service.

---

## 🧠 How the ML Works

```
User Input → Preprocessing → TF-IDF Vectorization → LinearSVC → Intent Tag
                                                                      ↓
                                                         Random Response from intents.json
```

1. **Preprocessing:** lowercase, remove punctuation, collapse whitespace
2. **TF-IDF:** converts text to weighted feature vectors (unigrams + bigrams)
3. **LinearSVC:** Support Vector Machine trained on 150+ labeled patterns
4. **Confidence:** Uses softmax on decision scores; if below 0.30 threshold → fallback
5. **Session Memory:** Last 5 messages stored per `session_id` in memory (resets on server restart)

---

## 📊 Training Data Summary

| Intent | Patterns |
|---|---|
| greeting | 15 |
| volunteer | 15 |
| programs | 15 |
| contact | 15 |
| internship | 15 |
| donation | 15 |
| about | 15 |
| working_hours | 15 |
| certificate | 15 |
| thanks | 15 |
| goodbye | 15 |
| fallback | 5 |
| **Total** | **~170** |

---

## 🔧 Adding New Intents

1. Open `intents.json`
2. Add a new object to the `"intents"` array:
```json
{
  "tag": "my_new_intent",
  "patterns": [
    "pattern one",
    "another pattern",
    "hinglish pattern bhi daal sakte ho"
  ],
  "responses": [
    "Response 1",
    "Response 2"
  ]
}
```
3. Retrain: `python train_model.py`
4. Restart: `python app.py`

---

*© 2026 NayePankh Foundation. All Rights Reserved.*
