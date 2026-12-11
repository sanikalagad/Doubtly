import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Database URL
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./doubtly.db")

# Secret Key
SECRET_KEY = os.getenv("SECRET_KEY", "local-development-only-change-me")
