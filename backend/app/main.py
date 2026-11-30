
from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database import engine

app = FastAPI(
    title="Doubtly API",
    description="Student Doubt Solving Platform",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to Doubtly!",
        "status": "Backend is running successfully"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/db-test")
def database_test():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "Doubtly connected to Supabase PostgreSQL!"
        }

    except Exception as e:
        print("DATABASE ERROR:", repr(e))

        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check VS Code terminal."
        )
