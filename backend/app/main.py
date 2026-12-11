from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.database import engine

app = FastAPI(
    title="Doubtly API",
    description="Student Doubt Solving Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8080", "http://127.0.0.1:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnswerCreate(BaseModel):
    author: str
    text: str = Field(min_length=1)


class QuestionCreate(BaseModel):
    author: str
    topic: str = "General"
    text: str = Field(min_length=1)


class CommunityCreate(BaseModel):
    name: str = Field(min_length=1)


seed_questions = [
    {"id": 1, "author": "Meera", "topic": "DSA", "text": "What is the difference between BFS and DFS, and when should I use each?", "answers": [{"author": "Rohan", "text": "BFS explores level by level using a queue, so it finds the shortest path in an unweighted graph.", "likes": 6, "dislikes": 0}]},
    {"id": 2, "author": "Aarav", "topic": "Maths", "text": "Why is the determinant of a matrix zero when its rows are linearly dependent?", "answers": [{"author": "Meera", "text": "A dependent row can be reduced to a zero row, and a matrix with a zero row has determinant 0.", "likes": 3, "dislikes": 0}]},
    {"id": 3, "author": "Kabir", "topic": "Physics", "text": "Why does a heavier object not fall faster in a vacuum?", "answers": []},
]

seed_users = [
    {"name": "Aarav", "field": "BSc Mathematics", "points": 128},
    {"name": "Meera", "field": "BSc Computer Science", "points": 96},
    {"name": "Rohan", "field": "MSc Mathematics", "points": 74},
    {"name": "Isha", "field": "MSc Computer Science", "points": 61},
    {"name": "Kabir", "field": "BSc Physics", "points": 35},
]

communities = [{"name": "DSA Study Circle", "messages": ["Meera: Anyone up for a mock test on Sunday?", "Rohan: Yes, send the link."]}]


@app.get("/")
def home():
    return {"message": "Welcome to Doubtly!", "status": "Backend is running successfully"}


@app.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


@app.get("/db-test")
def database_test():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "success", "message": "Database connection successful"}
    except Exception as error:
        print("DATABASE ERROR:", repr(error))
        raise HTTPException(status_code=503, detail="Database connection failed")


@app.get("/api/users")
def get_users():
    return seed_users


@app.get("/api/questions")
def get_questions(topic: Optional[str] = None):
    if topic:
        return [item for item in seed_questions if item["topic"].lower() == topic.lower()]
    return seed_questions


@app.post("/api/questions", status_code=201)
def create_question(payload: QuestionCreate):
    question = {"id": int(datetime.utcnow().timestamp() * 1000), "author": payload.author, "topic": payload.topic, "text": payload.text, "answers": []}
    seed_questions.insert(0, question)
    return question


@app.post("/api/questions/{question_id}/answers", status_code=201)
def create_answer(question_id: int, payload: AnswerCreate):
    question = next((item for item in seed_questions if item["id"] == question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    answer = {"author": payload.author, "text": payload.text, "likes": 0, "dislikes": 0}
    question["answers"].append(answer)
    return answer


@app.post("/api/questions/{question_id}/answers/{answer_index}/like")
def like_answer(question_id: int, answer_index: int):
    question = next((item for item in seed_questions if item["id"] == question_id), None)
    if not question or answer_index < 0 or answer_index >= len(question["answers"]):
        raise HTTPException(status_code=404, detail="Answer not found")
    question["answers"][answer_index]["likes"] += 1
    return question["answers"][answer_index]


@app.get("/api/communities")
def get_communities():
    return communities


@app.post("/api/communities", status_code=201)
def create_community(payload: CommunityCreate):
    community = {"name": payload.name, "messages": ["Community created"]}
    communities.append(community)
    return community
