import time
import os

from dotenv import load_dotenv
from flask import Flask, jsonify, request, session
from flask_cors import CORS
from flask_login import current_user

from app.auth import auth_bp
from app.config import CONFIG_MAP, DevelopmentConfig
from app.extensions import bcrypt, db, login_manager, migrate
from app.main import main_bp
from app.models import User


load_dotenv()


def create_app(config_name: str | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=False)

    selected_config = config_name or os.getenv("FLASK_ENV", "development")
    app.config.from_object(CONFIG_MAP.get(selected_config, DevelopmentConfig))

    if not app.config.get("SECRET_KEY"):
        raise RuntimeError("SECRET_KEY is required. Set it in your environment or .env file.")

    db.init_app(app)
    migrate.init_app(app, db)
    bcrypt.init_app(app)
    login_manager.init_app(app)
    CORS(
        app,
        resources={r"/api/*": {"origins": [app.config["FRONTEND_ORIGIN"]]}},
        supports_credentials=True,
    )

    login_manager.login_view = "auth.login"
    login_manager.login_message_category = "warning"
    login_manager.session_protection = "strong"

    @login_manager.user_loader
    def load_user(user_id: str):
        return db.session.get(User, int(user_id))

    @login_manager.unauthorized_handler
    def unauthorized():
        return jsonify({"error": "Authentication required."}), 401

    @app.before_request
    def enforce_idle_session_timeout():
        if not current_user.is_authenticated:
            return

        now = int(time.time())
        last_activity = session.get("last_activity")
        timeout = app.config["SESSION_TIMEOUT_SECONDS"]

        if last_activity and (now - int(last_activity)) > timeout:
            from flask_login import logout_user

            logout_user()
            session.clear()
            return jsonify({"error": "Session timed out due to inactivity."}), 401

        session["last_activity"] = now
        session.permanent = True

    @app.errorhandler(404)
    def handle_404(error):
        return jsonify({"error": str(error)}), 404

    @app.errorhandler(429)
    def handle_429(error):
        return jsonify({"error": str(error)}), 429

    @app.errorhandler(500)
    def handle_500(_error):
        return jsonify({"error": "Something went wrong. Please try again shortly."}), 500

    app.register_blueprint(main_bp)
    app.register_blueprint(auth_bp)

    return app
