from flask import jsonify
from flask_login import current_user, login_required

from app.main import main_bp


@main_bp.route("/api/v1/health")
def home():
    return jsonify({"status": "ok", "service": "authforge-backend"}), 200


@main_bp.route("/api/v1/dashboard")
@login_required
def dashboard():
    return (
        jsonify(
            {
                "message": "Authenticated dashboard data.",
                "user": current_user.to_dict(),
            }
        ),
        200,
    )
