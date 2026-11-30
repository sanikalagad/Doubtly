
from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func

from app.database import Base


class User(Base):

    __tablename__ = "users"

    # Primary Key
    user_id = Column(Integer, primary_key=True, index=True)

    # User Information
    name = Column(String(100), nullable=False)

    email = Column(String(255), unique=True, nullable=False, index=True)

    password_hash = Column(String(255), nullable=False)

    profile_image = Column(String(500), nullable=True)

    role = Column(String(20), nullable=False, default="student")

    points = Column(Integer, nullable=False, default=0)

    created_at = Column(
    DateTime(timezone=True),
    server_default=func.now(),
    nullable=False
)
