-- Схема базы данных PostgreSQL для проекта «Моя тарелка»
-- Содержит 2 таблицы: dishes (блюда) и requests (заявки и сохранённые рационы)

CREATE TABLE IF NOT EXISTS dishes (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL CHECK (char_length(trim(name)) >= 2),
  weight      INTEGER      NOT NULL CHECK (weight BETWEEN 30 AND 2000),
  liquid      BOOLEAN      NOT NULL DEFAULT FALSE,
  kcal        INTEGER      NOT NULL CHECK (kcal BETWEEN 20 AND 3000),
  p           INTEGER      NOT NULL CHECK (p BETWEEN 0 AND 300),
  f           INTEGER      NOT NULL CHECK (f BETWEEN 0 AND 300),
  c           INTEGER      NOT NULL CHECK (c BETWEEN 0 AND 400),
  prep_time   INTEGER      NOT NULL CHECK (prep_time BETWEEN 1 AND 240),
  ingredients TEXT         NOT NULL CHECK (char_length(trim(ingredients)) >= 3),
  recipe      TEXT         NOT NULL,
  meals       TEXT[]       NOT NULL DEFAULT ARRAY[]::TEXT[],
  diets       TEXT[]       NOT NULL DEFAULT ARRAY[]::TEXT[],
  allergens   TEXT[]       NOT NULL DEFAULT ARRAY[]::TEXT[],
  img         VARCHAR(300),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS requests (
  id            SERIAL PRIMARY KEY,
  user_name     VARCHAR(100) NOT NULL CHECK (char_length(trim(user_name)) >= 2),
  contact       VARCHAR(120) NOT NULL CHECK (char_length(trim(contact)) >= 3),
  goal          VARCHAR(200) NOT NULL DEFAULT 'Консультация по рациону',
  calories      INTEGER      CHECK (calories IS NULL OR (calories BETWEEN 600 AND 8000)),
  diet          VARCHAR(50)  NOT NULL DEFAULT 'Любой',
  allergies     TEXT[]       NOT NULL DEFAULT ARRAY[]::TEXT[],
  selected_menu JSONB        NOT NULL DEFAULT '[]'::JSONB,
  comment       TEXT         NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
