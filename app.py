import hashlib
import hmac
import os
import secrets
import sqlite3
from datetime import date
from functools import wraps
from flask import Flask, g, jsonify, redirect, render_template, request, session, url_for

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "progression.db")
USERNAME = os.getenv("APP_USERNAME", "j.paquot")
# PBKDF2-SHA256 hash; never put the password itself in client-side code.
PASSWORD_HASH = os.getenv("APP_PASSWORD_HASH", "f12d499c4a589ce7702d93f99edbaf6d$e606328247b2f6322139639288fb41b88c4ab08da8f3c5b2bc50626796da54ef")

app = Flask(__name__)
app.config.update(SECRET_KEY=os.getenv("SECRET_KEY", secrets.token_hex(32)), SESSION_COOKIE_HTTPONLY=True,
                  SESSION_COOKIE_SAMESITE="Lax", SESSION_COOKIE_SECURE=os.getenv("HTTPS_ONLY") == "1")

def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(_error):
    connection = g.pop("db", None)
    if connection: connection.close()

def init_db():
    with app.app_context():
        db().execute("CREATE TABLE IF NOT EXISTS measures (id INTEGER PRIMARY KEY, measured_on TEXT NOT NULL, weight REAL NOT NULL, waist REAL NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)")
        db().commit()

def verified_password(password):
    try:
        salt, expected = PASSWORD_HASH.split("$")
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 260000).hex()
        return hmac.compare_digest(actual, expected)
    except ValueError:
        return False

def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("user"): return jsonify(error="Authentification requise."), 401
        return view(*args, **kwargs)
    return wrapped

@app.route("/login", methods=["GET", "POST"])
def login():
    if session.get("user"): return redirect(url_for("home"))
    error = None
    if request.method == "POST":
        if request.form.get("username") == USERNAME and verified_password(request.form.get("password", "")):
            session.clear(); session["user"] = USERNAME
            return redirect(url_for("home"))
        error = "Identifiants incorrects."
    return render_template("login.html", error=error)

@app.post("/logout")
def logout():
    session.clear(); return redirect(url_for("login"))

@app.route("/")
def home():
    return redirect(url_for("login")) if not session.get("user") else render_template("index.html")

@app.route("/api/measures", methods=["GET", "POST"])
@login_required
def measures():
    if request.method == "GET":
        return jsonify([dict(row) for row in db().execute("SELECT id, measured_on, weight, waist FROM measures ORDER BY measured_on, id").fetchall()])
    data = request.get_json() or {}
    try:
        measured_on = date.fromisoformat(data["measured_on"]).isoformat(); weight = float(data["weight"]); waist = float(data["waist"])
        if weight <= 0 or waist <= 0: raise ValueError
    except (KeyError, TypeError, ValueError): return jsonify(error="Saisissez une date, un poids et un tour de ventre valides."), 400
    cursor = db().execute("INSERT INTO measures (measured_on, weight, waist) VALUES (?, ?, ?)", (measured_on, weight, waist)); db().commit()
    return jsonify(id=cursor.lastrowid), 201

@app.route("/api/measures/<int:measure_id>", methods=["PUT", "DELETE"])
@login_required
def measure(measure_id):
    if request.method == "DELETE":
        db().execute("DELETE FROM measures WHERE id = ?", (measure_id,)); db().commit(); return "", 204
    data = request.get_json() or {}
    try:
        measured_on = date.fromisoformat(data["measured_on"]).isoformat(); weight = float(data["weight"]); waist = float(data["waist"])
        if weight <= 0 or waist <= 0: raise ValueError
    except (KeyError, TypeError, ValueError): return jsonify(error="Valeurs invalides."), 400
    result = db().execute("UPDATE measures SET measured_on=?, weight=?, waist=? WHERE id=?", (measured_on, weight, waist, measure_id)); db().commit()
    return ("", 204) if result.rowcount else (jsonify(error="Mesure introuvable."), 404)

init_db()

if __name__ == "__main__":
    app.run(debug=True)
