import sys
import os
sys.path.append(os.getcwd())

import app.db.base
from app.db.session import SessionLocal
from app.models.user import User
from app.core.security import verify_password

def main():
    db = SessionLocal()
    email = "pro@sefaizo.com"
    user = db.query(User).filter_by(email=email).first()

    if not user:
        print(f"User {email} not found in DB.")
    else:
        print(f"User {email} found. Role: {user.role}")
        valid = verify_password("password123", user.password_hash)
        print(f"Password 'password123' valid: {valid}")

    db.close()

if __name__ == "__main__":
    main()
