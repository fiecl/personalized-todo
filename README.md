# Personalized Todo

One app for everything you want to get done and keep doing: todos, dailies, habits, health tracking
and achievements. Spring Boot + PostgreSQL backend, Angular frontend, everything in Docker.

## Run it

```bash
docker compose up --build
```

Then open **http://localhost:4202** and **create an account** (the first screen is the sign-in page). The first build downloads Maven and npm dependencies, so give it a few
minutes; after that it starts in seconds. Your data lives in the `pgdata` Docker volume and survives restarts.

```bash
docker compose down        # stop (keeps your data)
docker compose down -v     # stop and DELETE all data
docker compose logs -f backend
```

Optional settings (ports, timezone, DB password, **`JWT_SECRET`**) go in a `.env` file. See [`.env.example`](.env.example).

> **Before you expose this beyond your own machine:** set a long random `JWT_SECRET` (`openssl rand -base64 48`),
> set your own `POSTGRES_PASSWORD`, and consider `REGISTRATION_ENABLED=false` once your accounts exist.

More docs: **[FEATURES.md](FEATURES.md)** (everything the app does, plus a roadmap) and
**[SWAGGER.md](SWAGGER.md)** (how to explore and call the API from Swagger UI).

## What's inside

| Area | What you can do |
| --- | --- |
| **Today** | One screen with your dailies, habits, upcoming todos, health rings, level and latest achievements. |
| **Accounts** | Register and sign in with email + password. Every account has its own todos, dailies, habits, health data, categories and achievements. |
| **Todos** | Priorities, due dates (with overdue highlighting), your own colour-coded categories, checklists/subtasks, status (open / in progress / done), search, filters and sorting. |
| **Checklists** | Cards of your own items (packing list, groceries, a project), grouped by category, with progress bars, paste-a-list entry, "uncheck all" for reusable lists and "clear done". |
| **Goals** | Progress bars from a start to an end value in steps you choose (a 40-chapter book, 80 kg down to 70 kg), with percent, what is remaining, steps left, a pace estimate and confetti on completion. |
| **Supplies** | Soap, shampoo, groceries: log when you bought, started and finished each one. It learns how long they last and tells you when to restock. |
| **Calendar** | Month, week and day views, all-day and timed events, colours, repeating events, and your todo due dates alongside. |
| **Dailies** | Tasks you want done every day. They reset at midnight, track streaks, and you can go back and backfill a day you forgot. Pause one without losing its history. |
| **Habits** | Measurable daily targets (e.g. 8 glasses, 20 pages). +1 / -1 logging, current and best streaks, 30-day completion rate, last-7-days dots and a 12-week heat-map. |
| **Health** | Manually enter steps, water, sleep, weight, mood and notes per day; log meals (calories + protein/carbs/fat) and workouts; see ring progress against your goals and 7/14/30/90-day trend charts. |
| **Achievements** | 31 milestones across todos, dailies, habits and health, with progress bars, XP and levels. A toast pops up the moment one unlocks. |
| **Settings** | Your name and goals (steps, water, sleep, calories, protein, target weight). |

Categories are managed from the **🏷️ Categories** button on the Todos page (add, rename, recolour, pick an emoji, delete).

Light and dark mode (follows your system, toggle in the sidebar). Works on a phone-sized screen too.

## How it fits together

```
browser ──► nginx (frontend container, :4202)
              ├─ serves the Angular build
              ├─ /swagger-ui.html, /v3/api-docs  ──►  Spring Boot
              └─ /api/*  ──►  Spring Boot (backend container, :8080)  ──►  PostgreSQL (db container)
```

Host ports: frontend **4202**, backend **8082** (e.g. http://localhost:8082/actuator/health), PostgreSQL **5435** (user/password/db from `.env`, default `todo`/`todo`/`personalized_todo`). Inside the Docker network the containers still use 8080 and 5432.

```
backend/   Spring Boot 3.5, Java 21, JPA + Flyway migrations (src/main/resources/db/migration)
frontend/  Angular 20 (standalone components + signals), no UI framework, no chart library
```

### Backend packages (`com.personalizedtodo`)

`auth` (accounts, JWT, security), `category`, `checklist`, `goal`, `consumable`, `calendar`, `todo`, `daily`, `habit`, `health`, `achievement`, `profile`, `dashboard`, each with entity, repository,
service and REST controller. `common` holds the streak calculator and error handling.

### API cheat-sheet

| | |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | accounts (the first two are public, everything else needs a bearer token) |
| `GET/POST /api/categories`, `PUT/DELETE /api/categories/{id}` | your todo categories |
| `GET/POST /api/checklists`, `PUT/DELETE /api/checklists/{id}`, `POST /api/checklists/{id}/items`, `.../items/{itemId}/toggle`, `.../clear-completed`, `.../uncheck-all` | checklists and their items |
| `GET/POST /api/goals`, `PUT/DELETE /api/goals/{id}`, `POST /api/goals/{id}/advance?steps=`, `POST /api/goals/{id}/value` | goals and their progress |
| `GET/POST /api/consumables`, `PUT/DELETE /api/consumables/{id}`, `POST .../bought`, `.../start`, `.../finish`, `PUT/DELETE .../cycles/{cycleId}` | supplies and their buy / use / finish history |
| `GET /api/events?from=&to=`, `POST /api/events`, `PUT/DELETE /api/events/{id}` | calendar events (repeats expanded for the range) |
| `GET /api/dashboard` | everything for the Today screen |
| `GET/POST /api/todos`, `PUT/DELETE /api/todos/{id}`, `POST /api/todos/{id}/toggle` | todos |
| `GET/POST /api/dailies`, `POST /api/dailies/{id}/toggle?date=` | dailies |
| `GET/POST /api/habits`, `POST /api/habits/{id}/log?date=&delta=`, `GET /api/habits/{id}/history` | habits |
| `GET /api/health/day/{date}`, `PUT /api/health/day/{date}/log`, `GET /api/health/trends?from=&to=` | health log |
| `POST/DELETE /api/health/meals`, `POST/DELETE /api/health/workouts` | meals & workouts |
| `GET /api/achievements`, `/unseen`, `/level` | achievements & XP |
| `GET/PUT /api/profile` | name & goals |

Interactive API docs: **http://localhost:8082/swagger-ui.html** (see [SWAGGER.md](SWAGGER.md)).

### Accounts and data isolation

* Passwords are hashed with BCrypt. Sign-in returns a signed JWT (HS256, valid `JWT_EXPIRATION_HOURS`, default 7 days) that the UI sends as `Authorization: Bearer ...`.
* Every user-owned table has a `user_id` column enforced by Hibernate's `@TenantId`: all queries are automatically filtered to the signed-in user, so one account can never read or change another's rows.
* **Upgrading from the single-user version:** data created before accounts existed is adopted by the **first account that registers**, and your old free-text todo categories become real categories. New accounts get a starter set (Work, Personal, Health, Study, Errands) that you can edit or delete.
* There is no password reset or email verification yet (see the roadmap in FEATURES.md).

### How "today" and streaks work

* "Today" is decided on the server using `APP_TIMEZONE` (default `Asia/Manila`), so it's the same no matter where the container runs.
* A **streak** is the number of consecutive completed days. If today isn't done yet, yesterday's streak is still alive; it only breaks once a full day is missed.
* A habit day counts as done when the logged amount reaches the habit's daily target.

### Achievements and XP

Achievements are defined in code, in
[`AchievementCatalog.java`](backend/src/main/java/com/personalizedtodo/achievement/AchievementCatalog.java).
Each one is "metric >= target" where the metric comes from `AchievementStats`. To add your own, add a line to the
catalog (and a field to `AchievementStats` if you need a new number); no database change is required.
Services re-check achievements after every change, and the frontend asks for newly unlocked ones after each write.

XP: todo 10 (+10 if high/urgent), daily 5, habit day 5, health log 3, meal 1, workout 8, plus each achievement's bonus.
Level *n* starts at `100 * (n-1)^2` XP.

## Developing without Docker

```bash
# 1. a Postgres to talk to
docker run --rm -p 5432:5432 -e POSTGRES_DB=personalized_todo -e POSTGRES_USER=todo -e POSTGRES_PASSWORD=todo postgres:16-alpine

# 2. backend (Java 21 + Maven), http://localhost:8080
cd backend && mvn spring-boot:run

# 3. frontend (Node 22), http://localhost:4202 with /api proxied to :8080
cd frontend && npm install && npm start
```

Run the backend unit tests with `mvn test` (the streak calculator is covered).

## Troubleshooting

* **Backend fails on startup with a schema validation error**: the entities and `V1__init.sql` disagree. Fix the
  migration, or as a stop-gap start with `JPA_DDL_AUTO=update` in the backend's environment.
* **A port is taken**: set `FRONTEND_PORT`, `BACKEND_PORT` or `DB_PORT` in `.env`.
* **Changed DB credentials and it can't log in**: Postgres only applies credentials on first creation of the volume. Reset with `docker compose down -v` (deletes data).
* **"Invalid email or password" / sent back to the sign-in page**: tokens last `JWT_EXPIRATION_HOURS`, and changing `JWT_SECRET` signs everybody out. Just sign in again.
* **Forgot your password**: there is no reset flow yet. Register a new account, or reset the hash directly in the `app_user` table.
* **Registration says it is disabled**: `REGISTRATION_ENABLED=false` is set in `.env`.

## Ideas for next steps

See the roadmap in [FEATURES.md](FEATURES.md).
