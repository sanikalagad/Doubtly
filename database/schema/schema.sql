-- Doubtly core schema (PostgreSQL / Supabase)
-- Run this in Supabase SQL editor or psql.

CREATE TABLE IF NOT EXISTS users (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  points INT NOT NULL DEFAULT 0,
  role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student','mentor','admin')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doubts (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  subject VARCHAR(100) NOT NULL,
  tags VARCHAR(255) DEFAULT '',
  image_url TEXT NULL,
  views INT NOT NULL DEFAULT 0,
  best_answer_id INT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS answers (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  doubt_id INT NOT NULL REFERENCES doubts(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_best BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_best_answer') THEN
    ALTER TABLE doubts ADD CONSTRAINT fk_best_answer FOREIGN KEY (best_answer_id) REFERENCES answers(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS answer_likes (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  answer_id INT NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (answer_id, user_id)
);

CREATE TABLE IF NOT EXISTS study_groups (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  subject VARCHAR(100) DEFAULT 'General',
  description TEXT,
  admin_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_members (
  id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  group_id INT NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (group_id, user_id)
);

-- Seed (password for all demo users: "password123")
INSERT INTO users (name, email, password_hash, points, role) VALUES
('Aarav Sharma', 'aarav@doubtly.com',  '$2a$10$0z8N2gWmG0h2mJ2k6o7l3e3l5oJm9r2g6r1Yq0c7n6n8m9m4m8i5W', 42, 'student'),
('Maya Patel',   'maya@doubtly.com',   '$2a$10$0z8N2gWmG0h2mJ2k6o7l3e3l5oJm9r2g6r1Yq0c7n6n8m9m4m8i5W', 31, 'student'),
('Rohan Das',    'rohan@doubtly.com',  '$2a$10$0z8N2gWmG0h2mJ2k6o7l3e3l5oJm9r2g6r1Yq0c7n6n8m9m4m8i5W', 15, 'mentor')
ON CONFLICT (email) DO NOTHING;
