import re
import threading
import time
from dataclasses import dataclass


EMAIL_PATTERN = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


@dataclass
class AttemptRecord:
    first_attempt_ts: float
    failed_attempts: int = 0
    lockout_until: float = 0.0


_attempt_store: dict[str, AttemptRecord] = {}
_attempt_lock = threading.Lock()


def normalize_email(email: str) -> str:
    return email.strip().lower()


def is_email_valid(email: str) -> bool:
    return bool(EMAIL_PATTERN.match(normalize_email(email)))


def password_strength_issues(password: str) -> list[str]:
    issues: list[str] = []
    if len(password) < 10:
        issues.append("Password must be at least 10 characters long.")
    if not re.search(r"[A-Z]", password):
        issues.append("Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        issues.append("Password must include at least one lowercase letter.")
    if not re.search(r"\d", password):
        issues.append("Password must include at least one number.")
    if not re.search(r"[^A-Za-z0-9]", password):
        issues.append("Password must include at least one special character.")
    return issues


def _build_key(ip_address: str, email: str) -> str:
    return f"{ip_address}:{normalize_email(email)}"


def is_login_locked(ip_address: str, email: str) -> tuple[bool, int]:
    now = time.time()
    key = _build_key(ip_address, email)
    with _attempt_lock:
        record = _attempt_store.get(key)
        if not record:
            return False, 0

        if record.lockout_until > now:
            seconds_left = max(int(record.lockout_until - now), 1)
            return True, seconds_left

        if record.lockout_until and record.lockout_until <= now:
            _attempt_store.pop(key, None)

    return False, 0


def register_failed_login(
    ip_address: str,
    email: str,
    max_attempts: int,
    window_seconds: int,
    lockout_seconds: int,
) -> tuple[bool, int]:
    now = time.time()
    key = _build_key(ip_address, email)

    with _attempt_lock:
        record = _attempt_store.get(key)

        if not record:
            record = AttemptRecord(first_attempt_ts=now, failed_attempts=1)
            _attempt_store[key] = record
            return False, 0

        if now - record.first_attempt_ts > window_seconds:
            record.first_attempt_ts = now
            record.failed_attempts = 1
            record.lockout_until = 0.0
            return False, 0

        record.failed_attempts += 1

        if record.failed_attempts >= max_attempts:
            record.lockout_until = now + lockout_seconds
            return True, lockout_seconds

    return False, 0


def clear_login_attempts(ip_address: str, email: str) -> None:
    key = _build_key(ip_address, email)
    with _attempt_lock:
        _attempt_store.pop(key, None)
