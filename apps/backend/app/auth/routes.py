from flask import current_app, jsonify, request
from flask_login import current_user, login_required, login_user, logout_user
from sqlalchemy.exc import IntegrityError

from app.auth import auth_bp
from app.auth.utils import (
    clear_login_attempts,
    is_email_valid,
    is_login_locked,
    normalize_email,
    password_strength_issues,
    register_failed_login,
)
from app.extensions import db
from app.models import User


@auth_bp.route("/api/v1/auth/register", methods=["POST"])
def register():
    if current_user.is_authenticated:
        return jsonify({"error": "Already authenticated."}), 400

    payload = request.get_json(silent=True) or {}
    username = (payload.get("username") or "").strip()
    email = payload.get("email") or ""
    password = payload.get("password") or ""
    confirm_password = payload.get("confirmPassword") or ""

    errors = {}
    if len(username) < 3 or len(username) > 40:
        errors["username"] = "Username must be between 3 and 40 characters."
    if not is_email_valid(email):
        errors["email"] = "Please enter a valid email address."

    pw_issues = password_strength_issues(password)
    if pw_issues:
        errors["password"] = " ".join(pw_issues)
    if password != confirm_password:
        errors["confirmPassword"] = "Passwords must match."

    if errors:
        return jsonify({"error": "Validation failed.", "fields": errors}), 400

    normalized_email = normalize_email(email)

    existing_user = User.query.filter(
        (User.email == normalized_email) | (User.username == username)
    ).first()
    if existing_user:
        return jsonify({"error": "An account with that email or username already exists."}), 409

    user = User(username=username, email=normalized_email)
    user.set_password(password)

    try:
        db.session.add(user)
        db.session.commit()
        return jsonify({"message": "Account created successfully."}), 201
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "An account with that email or username already exists."}), 409


@auth_bp.route("/api/v1/auth/login", methods=["POST"])
def login():
    if current_user.is_authenticated:
        return jsonify({"error": "Already authenticated."}), 400

    payload = request.get_json(silent=True) or {}
    email = payload.get("email") or ""
    password = payload.get("password") or ""
    remember = bool(payload.get("remember", False))

    if not is_email_valid(email) or not password:
        return jsonify({"error": "Invalid email or password."}), 400

    normalized_email = normalize_email(email)
    forwarded_for = request.headers.get("X-Forwarded-For", "")
    ip_address = (
        forwarded_for.split(",")[0].strip() if forwarded_for else (request.remote_addr or "unknown")
    )

    is_locked, seconds_left = is_login_locked(ip_address, normalized_email)
    if is_locked:
        return jsonify(
            {"error": f"Too many failed attempts. Try again in {seconds_left} seconds."}
        ), 429

    user = User.query.filter_by(email=normalized_email).first()
    if not user or not user.check_password(password):
        did_lock, lock_seconds = register_failed_login(
            ip_address=ip_address,
            email=normalized_email,
            max_attempts=current_app.config["LOGIN_MAX_ATTEMPTS"],
            window_seconds=current_app.config["LOGIN_ATTEMPT_WINDOW_SECONDS"],
            lockout_seconds=current_app.config["LOGIN_LOCKOUT_SECONDS"],
        )
        if did_lock:
            return jsonify(
                {
                    "error": "Too many failed attempts."
                    f" Account temporarily locked for {lock_seconds} seconds."
                }
            ), 429
        return jsonify({"error": "Invalid email or password."}), 401

    clear_login_attempts(ip_address, normalized_email)
    login_user(user, remember=remember, force=False, fresh=True)
    return jsonify({"message": "Welcome back.", "user": user.to_dict()}), 200


@auth_bp.route("/api/v1/auth/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    return jsonify({"message": "You have been signed out."}), 200


@auth_bp.route("/api/v1/auth/me", methods=["GET"])
@login_required
def profile():
    return jsonify({"user": current_user.to_dict()}), 200


@auth_bp.route("/api/v1/auth/change-password", methods=["POST"])
@login_required
def change_password():
    payload = request.get_json(silent=True) or {}
    current_password = payload.get("currentPassword") or ""
    new_password = payload.get("newPassword") or ""
    confirm_new_password = payload.get("confirmNewPassword") or ""

    if not current_user.check_password(current_password):
        return jsonify({"error": "Current password is incorrect."}), 400

    if new_password != confirm_new_password:
        return jsonify({"error": "Passwords must match."}), 400

    if current_user.check_password(new_password):
        return jsonify({"error": "New password must be different from your current password."}), 400

    pw_issues = password_strength_issues(new_password)
    if pw_issues:
        return jsonify({"error": " ".join(pw_issues)}), 400

    current_user.set_password(new_password)
    db.session.commit()
    return jsonify({"message": "Password updated successfully."}), 200
