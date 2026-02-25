import sys
import os
sys.path.append(os.getcwd())

from app.db.session import SessionLocal
import app.db.base
from app.models.user import User
from app.core.security import get_password_hash

def main():
    db = SessionLocal()
    email = "pro@sefaizo.com"
    user = db.query(User).filter_by(email=email).first()
    if not user:
        user = User(
            email=email,
            password_hash=get_password_hash("password123"),
            role="PRO",
            first_name="Jean",
            last_name="Pro"
        )
        db.add(user)
        print("Created new PRO user.")
    else:
        user.password_hash = get_password_hash("password123")
        user.role = "PRO"
        print("Updated PRO user role and password.")
    
    db.commit()
    db.close()

if __name__ == "__main__":
    main()
