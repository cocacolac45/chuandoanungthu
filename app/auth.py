import re
import hashlib
import hmac
import os
import secrets
import sqlite3
import time

from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field


BASE_DIR = Path(__file__).resolve().parent.parent

DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

DB_PATH = DATA_DIR / "users.db"

COOKIE_NAME = "breastcare_session"

SESSION_DURATION = 86400

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_db():

    conn = sqlite3.connect(DB_PATH, timeout=10)

    conn.row_factory = sqlite3.Row

    conn.execute("PRAGMA foreign_keys = ON")

    return conn


def init_db():

    with get_db() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                expires_at INTEGER NOT NULL,

                FOREIGN KEY (user_id)
                    REFERENCES users(id)
                    ON DELETE CASCADE
            )
        """)


def hash_password(password):

    salt = secrets.token_hex(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(salt),
        600000
    ).hex()

    return f"{salt}${password_hash}"


def verify_password(password, stored_hash):

    salt, expected_hash = stored_hash.split("$", 1)

    actual_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(salt),
        600000
    ).hex()

    return hmac.compare_digest(
        actual_hash,
        expected_hash
    )


def hash_token(token):

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def get_current_user(request: Request):

    token = request.cookies.get(COOKIE_NAME)

    if not token:
        return None

    with get_db() as conn:

        user = conn.execute("""
            SELECT
                users.id,
                users.full_name,
                users.username

            FROM sessions

            JOIN users
                ON sessions.user_id = users.id

            WHERE sessions.token_hash = ?
              AND sessions.expires_at > ?
        """, (
            hash_token(token),
            int(time.time())
        )).fetchone()

    return dict(user) if user else None


class RegisterRequest(BaseModel):

    full_name: str = Field(
        min_length=11,
        max_length=100
    )

    username: str = Field(
        min_length=3,
        max_length=50
    )

    password: str = Field(
        min_length=12,
        max_length=128
    )

class LoginRequest(BaseModel):

    username: str = Field(min_length=1, max_length=50)

    password: str = Field(min_length=1, max_length=128)


@router.post("/register", status_code=201)
def register(payload: RegisterRequest):

    email = payload.full_name.strip().lower()

    username = payload.username.strip().lower()

    password = payload.password

    # KIEM TRA GMAIL

    if not re.fullmatch(
        r"[a-zA-Z0-9._%+-]+@gmail\.com",
        email
    ):

        raise HTTPException(
            status_code=400,
            detail="Vui lòng nhập địa chỉ Gmail hợp lệ."
        )

    # KIEM TRA TEN DANG NHAP

    if not re.fullmatch(
        r"(?=.*[a-zA-Z])[a-zA-Z0-9]{3,50}",
        username
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Tên đăng nhập từ 3–50 ký tự, "
                "chỉ gồm chữ cái và số, "
                "bắt buộc có ít nhất một chữ cái."
            )
        )

    # KIEM TRA MAT KHAU

    if (
        len(password) < 12
        or not re.search(r"[a-zA-Z]", password)
        or not re.search(r"[0-9]", password)
        or not re.search(r"[^a-zA-Z0-9\s]", password)
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Mật khẩu tối thiểu 12 ký tự, "
                "bao gồm chữ cái, chữ số "
                "và ký tự đặc biệt."
            )
        )

    password_hash = hash_password(password)

    try:

        with get_db() as conn:

            conn.execute("BEGIN IMMEDIATE")

            existing_email = conn.execute("""
                SELECT id
                FROM users
                WHERE LOWER(full_name) = ?
            """, (email,)).fetchone()

            if existing_email:

                raise HTTPException(
                    status_code=409,
                    detail="Gmail này đã được đăng ký."
                )

            conn.execute("""
                INSERT INTO users (
                    full_name,
                    username,
                    password_hash
                )
                VALUES (?, ?, ?)
            """, (
                email,
                username,
                password_hash
            ))

    except sqlite3.IntegrityError:

        raise HTTPException(
            status_code=409,
            detail="Tên đăng nhập đã tồn tại."
        )

    return {
        "message": "Đăng ký tài khoản thành công."
    }


@router.post("/login")
def login(payload: LoginRequest, request: Request):

    username = payload.username.strip().lower()

    with get_db() as conn:

        user = conn.execute("""
            SELECT *
            FROM users
            WHERE username = ?
        """, (username,)).fetchone()

        if not user or not verify_password(
            payload.password,
            user["password_hash"]
        ):

            raise HTTPException(
                status_code=401,
                detail="Tên đăng nhập hoặc mật khẩu không đúng."
            )

        token = secrets.token_urlsafe(32)

        old_token = request.cookies.get(COOKIE_NAME)

        if old_token:
            conn.execute("""
                DELETE FROM sessions
                WHERE token_hash = ?
            """, (hash_token(old_token),))

        conn.execute("""
            DELETE FROM sessions
            WHERE expires_at <= ?
        """, (int(time.time()),))

        conn.execute("""
            INSERT INTO sessions (
                token_hash,
                user_id,
                expires_at
            )
            VALUES (?, ?, ?)
        """, (
            hash_token(token),
            user["id"],
            int(time.time()) + SESSION_DURATION
        ))

    response = JSONResponse({
        "message": "Đăng nhập thành công.",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "username": user["username"]
        }
    })

    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=os.getenv("COOKIE_SECURE", "0") == "1",
        samesite="lax",
        max_age=SESSION_DURATION,
        path="/"
    )

    return response


@router.get("/me")
def current_user(request: Request):

    user = get_current_user(request)

    if not user:

        raise HTTPException(
            status_code=401,
            detail="Bạn chưa đăng nhập."
        )

    return user


@router.post("/logout")
def logout(request: Request):

    token = request.cookies.get(COOKIE_NAME)

    if token:

        with get_db() as conn:

            conn.execute("""
                DELETE FROM sessions
                WHERE token_hash = ?
            """, (hash_token(token),))

    response = JSONResponse({
        "message": "Đăng xuất thành công."
    })

    response.delete_cookie(
        COOKIE_NAME,
        path="/"
    )

    return response