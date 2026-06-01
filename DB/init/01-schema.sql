-- Optional bootstrap schema (Alembic is the source of truth for BE migrations).
-- Tables are created by FastAPI/Alembic on first run.

CREATE DATABASE IF NOT EXISTS dyte_app
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
