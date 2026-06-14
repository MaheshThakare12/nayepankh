# ============================================================
#  app.py — Flask API Server for NayePankh ML Chatbot
#  NayePankh Foundation Platform
# ============================================================
#
#  USAGE:
#    1. python train_model.py      (first time only — trains the model)
#    2. python app.py              (starts the API server)
#
#  Endpoints:
#    GET  /health     → Health check
#    POST /chat       → Chatbot response
#    GET  /intents    → List all intent tags (debug)
# ============================================================

import os
import re
import json
import time
import uuid
import random
import string
import pickle
import logging
from datetime import datetime, timezone
from collections import defaultdict, deque

from flask import Flask, request, jsonify
from flask_cors import CORS

# ── Logging Setup ─────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
logger = logging.getLogger(__name__)

# ── Paths ─────────────────────────────────────────────────
BASE_DIR        = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH      = os.path.join(BASE_DIR, "model", "chatbot_model.pkl")
VECTORIZER_PATH = os.path.join(BASE_DIR, "model", "vectorizer.pkl")
INTENTS_PATH    = os.path.join(BASE_DIR, "intents.json")

# ── Confidence Threshold ──────────────────────────────────
CONFIDENCE_THRESHOLD = 0.30   # Below this → fallback response
MEMORY_SIZE          = 5      # Max messages remembered per session

# ── Flask App ─────────────────────────────────────────────
app = Flask(__name__)

# Allow all origins (needed for GitHub Pages → localhost dev)
CORS(app, resources={r"/*": {"origins": "*"}})

# ── Load ML Model & Data ──────────────────────────────────
logger.info("Loading ML model and vectorizer...")

try:
    with open(MODEL_PATH, "rb") as f:
        clf = pickle.load(f)
    with open(VECTORIZER_PATH, "rb") as f:
        vectorizer = pickle.load(f)
    logger.info("✅ Model and vectorizer loaded successfully.")
except FileNotFoundError as e:
    logger.error(
        "❌ Model files not found! Run 'python train_model.py' first.\n"
        f"   Missing: {e.filename}"
    )
    clf = None
    vectorizer = None

# Load intents for response lookup
with open(INTENTS_PATH, "r", encoding="utf-8") as f:
    intents_data = json.load(f)

# Build a quick lookup: tag → list of responses
RESPONSES_MAP: dict[str, list[str]] = {}
for intent in intents_data["intents"]:
    RESPONSES_MAP[intent["tag"]] = intent["responses"]

FALLBACK_RESPONSES = RESPONSES_MAP.get(
    "fallback",
    ["I'm not sure about that. Please contact us at info@nayepankh.org 😊"]
)

# ── In-Memory Session Storage ─────────────────────────────
# Stores last N messages per session_id
# Format: { session_id: deque([ {"role": "user"/"bot", "text": "..."} ]) }
session_memory: dict[str, deque] = defaultdict(lambda: deque(maxlen=MEMORY_SIZE))

# ── Text Preprocessing ────────────────────────────────────
def preprocess(text: str) -> str:
    """Lowercase, strip punctuation, collapse whitespace."""
    text = text.lower().strip()
    text = re.sub(r"[%s]" % re.escape(string.punctuation), " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# ── Intent Prediction ─────────────────────────────────────
def predict_intent(user_text: str):
    """
    Returns (tag: str, confidence: float).
    Uses decision_function scores converted to pseudo-probabilities
    via softmax for LinearSVC.
    """
    if clf is None or vectorizer is None:
        return "fallback", 0.0

    processed = preprocess(user_text)
    vec       = vectorizer.transform([processed])

    # LinearSVC provides decision_function (not predict_proba)
    scores = clf.decision_function(vec)[0]

    # Softmax to convert scores → probabilities
    exp_scores = [2.718 ** s for s in scores]
    total      = sum(exp_scores)
    probs      = [s / total for s in exp_scores]

    best_idx    = int(max(range(len(probs)), key=lambda i: probs[i]))
    best_conf   = probs[best_idx]
    best_tag    = clf.classes_[best_idx]

    return best_tag, round(best_conf, 4)


# ── Session Helper ────────────────────────────────────────
def get_session_context(session_id: str) -> list[dict]:
    """Return list of recent messages for a session."""
    return list(session_memory[session_id])


def store_message(session_id: str, role: str, text: str):
    """Store a message in the session memory."""
    session_memory[session_id].append({
        "role": role,
        "text": text,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })


# ═══════════════════════════════════════════════════════════
#  ROUTES
# ═══════════════════════════════════════════════════════════

@app.route("/health", methods=["GET"])
def health():
    """Health check endpoint."""
    return jsonify({
        "status": "ok",
        "model_loaded": clf is not None,
        "intents_count": len(RESPONSES_MAP),
        "timestamp": datetime.now(timezone.utc).isoformat()
    }), 200


@app.route("/chat", methods=["POST"])
def chat():
    """
    Main chatbot endpoint.

    Request  JSON: { "message": "...", "session_id": "optional-uuid" }
    Response JSON: { "response": "...", "intent": "...", "confidence": 0.85,
                     "session_id": "...", "context": [...last N messages] }
    """
    try:
        data = request.get_json(silent=True)

        # Validate request body
        if not data or "message" not in data:
            return jsonify({"error": "Request body must include 'message' field."}), 400

        user_message = str(data.get("message", "")).strip()
        if not user_message:
            return jsonify({"error": "Message cannot be empty."}), 400

        if len(user_message) > 500:
            return jsonify({"error": "Message too long (max 500 characters)."}), 400

        # Session ID — generate one if not provided
        session_id = str(data.get("session_id", "") or "").strip()
        if not session_id:
            session_id = str(uuid.uuid4())

        logger.info(f"[{session_id[:8]}] User: {user_message!r}")

        # Store user message in session memory
        store_message(session_id, "user", user_message)

        # Predict intent
        tag, confidence = predict_intent(user_message)

        # Apply confidence threshold
        if confidence < CONFIDENCE_THRESHOLD or tag == "fallback":
            tag      = "fallback"
            response = random.choice(FALLBACK_RESPONSES)
        else:
            responses = RESPONSES_MAP.get(tag, FALLBACK_RESPONSES)
            response  = random.choice(responses)

        logger.info(f"[{session_id[:8]}] Intent: {tag} ({confidence:.2f}) → {response[:60]!r}...")

        # Store bot response in session memory
        store_message(session_id, "bot", response)

        return jsonify({
            "response":   response,
            "intent":     tag,
            "confidence": confidence,
            "session_id": session_id,
            "context":    get_session_context(session_id)
        }), 200

    except Exception as e:
        logger.exception("Unexpected error in /chat endpoint")
        return jsonify({
            "error":    "Internal server error. Please try again.",
            "response": "Sorry, something went wrong on my end. Please contact us at info@nayepankh.org 😊"
        }), 500


@app.route("/intents", methods=["GET"])
def list_intents():
    """Debug endpoint — list all available intent tags."""
    return jsonify({
        "intents": list(RESPONSES_MAP.keys()),
        "count":   len(RESPONSES_MAP)
    }), 200


@app.route("/session/<session_id>", methods=["GET"])
def get_session(session_id: str):
    """Retrieve conversation history for a session."""
    history = get_session_context(session_id)
    return jsonify({
        "session_id": session_id,
        "message_count": len(history),
        "history": history
    }), 200


@app.route("/session/<session_id>", methods=["DELETE"])
def clear_session(session_id: str):
    """Clear conversation memory for a session."""
    if session_id in session_memory:
        del session_memory[session_id]
    return jsonify({"message": f"Session {session_id} cleared."}), 200


# ── 404 & 405 Handlers ───────────────────────────────────
@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Endpoint not found."}), 404

@app.errorhandler(405)
def method_not_allowed(e):
    return jsonify({"error": "Method not allowed."}), 405


# ── Entry Point ───────────────────────────────────────────
if __name__ == "__main__":
    logger.info("🌱 NayePankh Chatbot API starting...")
    logger.info("   POST /chat        → Chatbot response")
    logger.info("   GET  /health      → Health check")
    logger.info("   GET  /intents     → List all intents")
    logger.info("   Server running at http://0.0.0.0:5000\n")
    app.run(host="0.0.0.0", port=5000, debug=False)
