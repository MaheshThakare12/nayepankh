# ============================================================
#  train_model.py — ML Model Training Script
#  NayePankh Foundation Chatbot
# ============================================================
#
#  USAGE:
#    python train_model.py
#
#  This script:
#   1. Loads intents.json (training data)
#   2. Vectorizes patterns using TF-IDF
#   3. Trains an SVM classifier for intent detection
#   4. Saves model + vectorizer to model/ folder
# ============================================================

import sys
import io

# Force UTF-8 output so Windows cp1252 terminal doesn't choke on special chars
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

import json
import os
import pickle
import random
import numpy as np

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
from sklearn.preprocessing import LabelEncoder

# ── Text Preprocessing ────────────────────────────────────
import re
import string

def preprocess(text: str) -> str:
    """
    Lowercase, remove punctuation, strip extra whitespace.
    Keeps Hinglish words intact.
    """
    text = text.lower().strip()
    text = re.sub(r"[%s]" % re.escape(string.punctuation), " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# ── Load Training Data ────────────────────────────────────
print("=" * 55)
print("  NayePankh Chatbot — Model Training")
print("=" * 55)

INTENTS_FILE = os.path.join(os.path.dirname(__file__), "intents.json")
MODEL_DIR    = os.path.join(os.path.dirname(__file__), "model")

with open(INTENTS_FILE, "r", encoding="utf-8") as f:
    intents_data = json.load(f)

# Build lists: patterns → labels
patterns = []
labels   = []

for intent in intents_data["intents"]:
    tag = intent["tag"]
    for pattern in intent["patterns"]:
        patterns.append(preprocess(pattern))
        labels.append(tag)

print(f"\n✅ Loaded {len(patterns)} training patterns across {len(set(labels))} intents.\n")

# ── Train / Test Split ────────────────────────────────────
# Using 10% test split — dataset is small so we want max training data
X_train, X_test, y_train, y_test = train_test_split(
    patterns, labels, test_size=0.10, random_state=42, stratify=labels
)
print(f"   Training samples : {len(X_train)}")
print(f"   Testing  samples : {len(X_test)}\n")

# ── TF-IDF Vectorizer ─────────────────────────────────────
# ngram_range=(1,2)  captures both unigrams and bigrams
# sublinear_tf       applies log normalization (better for sparse text)
vectorizer = TfidfVectorizer(
    ngram_range=(1, 2),
    sublinear_tf=True,
    strip_accents="unicode",
    analyzer="word",
    min_df=1
)

X_train_vec = vectorizer.fit_transform(X_train)
X_test_vec  = vectorizer.transform(X_test)

# ── Train Classifier ─────────────────────────────────────
# LinearSVC generally outperforms Naive Bayes on short-text intent classification.
# C=2.0 gives a tighter margin — better for small, well-separated intent datasets.

from sklearn.model_selection import cross_val_score

print("📊 Training LinearSVC classifier...")
clf = LinearSVC(C=2.0, max_iter=5000, random_state=42)

# 5-fold cross-validation on the FULL dataset for an unbiased accuracy estimate
X_all_vec = vectorizer.fit_transform(patterns)   # fit on all data for CV
cv_scores  = cross_val_score(clf, X_all_vec, labels, cv=5, scoring="accuracy")
print(f"   5-Fold CV Accuracy : {cv_scores.mean()*100:.1f}% (+/- {cv_scores.std()*100:.1f}%)")

# Final fit on training split
X_train_vec = vectorizer.fit_transform(X_train)  # re-fit only on train split
X_test_vec  = vectorizer.transform(X_test)
clf.fit(X_train_vec, y_train)

# ── Evaluate ──────────────────────────────────────────────
y_pred = clf.predict(X_test_vec)
acc    = accuracy_score(y_test, y_pred)

print(f"\n🎯 Training complete!")
print(f"   Test Accuracy : {acc * 100:.1f}%\n")
print("📋 Classification Report:")
print(classification_report(y_test, y_pred, zero_division=0))

# ── Save Model & Vectorizer ───────────────────────────────
os.makedirs(MODEL_DIR, exist_ok=True)

model_path     = os.path.join(MODEL_DIR, "chatbot_model.pkl")
vectorizer_path = os.path.join(MODEL_DIR, "vectorizer.pkl")

with open(model_path, "wb") as f:
    pickle.dump(clf, f)

with open(vectorizer_path, "wb") as f:
    pickle.dump(vectorizer, f)

print(f"💾 Model saved     → {model_path}")
print(f"💾 Vectorizer saved → {vectorizer_path}")
print("\n✅ Training complete! Run 'python app.py' to start the chatbot server.\n")
