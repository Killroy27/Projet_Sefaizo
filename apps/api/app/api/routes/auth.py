from datetime import timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core import security
from app.core.config import settings
from app.api import deps
from app.db.session import get_db
from app.models.user import User
from app.schemas.user import User as UserSchema, UserCreate, UserProfile, UserProfileUpdate, PasswordChange
from app.schemas.token import Token

router = APIRouter()


# ─── Auth ────────────────────────────────────────────────────────────────────

@router.post("/login", response_model=Token)
def login_access_token(
    db: Session = Depends(get_db),
    form_data: OAuth2PasswordRequestForm = Depends()
) -> Any:
    """OAuth2 compatible token login — returns an access token."""
    user = db.query(User).filter(User.email == form_data.username).first()

    if not user or not security.verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect email or password")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user.id, expires_delta=access_token_expires
        ),
        "token_type": "bearer",
        "user": user,
    }


@router.post("/register", response_model=UserSchema, status_code=201)
def register_user(
    *,
    db: Session = Depends(get_db),
    user_in: UserCreate,
) -> Any:
    """Create new user without the need to be logged in."""
    user = db.query(User).filter(User.email == user_in.email).first()
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this username already exists in the system",
        )

    user = User(
        email=user_in.email,
        password_hash=security.get_password_hash(user_in.password),
        role=user_in.role,
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        phone=user_in.phone,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ─── Profile ─────────────────────────────────────────────────────────────────

@router.get("/me", response_model=UserProfile)
def get_my_profile(
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Return the profile of the currently authenticated user."""
    return current_user


@router.put("/me", response_model=UserProfile)
def update_my_profile(
    *,
    db: Session = Depends(get_db),
    data: UserProfileUpdate,
    current_user: User = Depends(deps.get_current_active_user),
) -> Any:
    """Update first_name, last_name, and/or phone of the current user."""
    if data.first_name is not None:
        current_user.first_name = data.first_name
    if data.last_name is not None:
        current_user.last_name = data.last_name
    if data.phone is not None:
        current_user.phone = data.phone

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/change-password", status_code=200)
def change_password(
    *,
    db: Session = Depends(get_db),
    data: PasswordChange,
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Change the password for the current user."""
    if not security.verify_password(data.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )

    current_user.password_hash = security.get_password_hash(data.new_password)
    db.add(current_user)
    db.commit()
    return {"message": "Password updated"}
