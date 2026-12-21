# Defense Notes — "Moya Tarelka" (Solo, 15 min)

- 0:00–5:00 — Talk + Live Demo
- 5:00–15:00 — Q&A

---

## 1. What this site is (0:00–0:30)
- Personal meal planner, calorie calculator, recipe catalog, and AI nutritionist.
- Helps users count daily calories and water, build a day menu, make a shopping list, and cook step by step.
- Frontend: 5 HTML pages, plain JavaScript (12 files), Tailwind CSS. No React or Vue.
- Backend: Node.js + Express 5 + TypeScript.
- Database: PostgreSQL (`pg`) with 2 tables (`dishes` and `requests`).
- SQL files: `database/schema.sql` (tables + checks) and `database/seed.sql` (22 real dishes).
- AI chat: Gemini (`gemini-3.5-flash-lite`) on the server + simple local backup if no key.

---

## 2. Pages & features (0:30–3:00)

### `index.html` — Home
- Header: links, light/dark theme button, mobile burger menu (375px, closes on click or `Escape`).
- Hero: round dish photo (changes with theme) + goal switch (`Lose` / `Keep` / `Gain`). Updates calories, macros, and dish.
- Bento grid (4 cards): water demo, AI chat shortcut, shopping list checkboxes, dish counter.
- Healthy Plate: interactive SVG (`1/2` veggies, `1/4` protein, `1/4` carbs, healthy fats).
- Dishes section: loads from `GET /api/dishes`, loading skeletons, search, meal and diet filters.
- FAQ using `<details>`.
- Request form (`#consult`): checks name, contact, goal, then sends `POST /api/requests`.

### `catalog.html` & `dish.html` — Catalog & Cooking
- `catalog.html`: search, meal filter, diet filter, sort, max-calorie slider, reset button.
- Click card → quick-view modal with SVG macro chart and allergens.
- `dish.html?id=...`: sticky photo + donut chart on the left; cooking mode on the right.
- Portion buttons (`x0.5`, `x1`, `x1.5`, `x2`) update weight, calories, macros, and chart.
- Ingredient checklist: check what you have, copy only missing items.
- Step-by-step recipe cards with progress bar. Related dishes at the bottom.

### `planner.html` — Meal Planner
- Form: gender, age, height, weight, activity, goal.
- Uses Mifflin-St Jeor formula → calorie ring, BMI bar (4 zones), macro bars, Healthy Plate.
- Water tracker: `weight * 0.03` liters, clickable drops, saved per day in `localStorage`.
- Diet + 4 allergy filters (`Lactose`, `Gluten`, `Nuts`, `Fish`).
- Day timeline (4 meals: breakfast, lunch, snack, dinner).
- **Pin** a dish you like, **Swap** any other dish, or rebuild the rest.
- Shopping list modal: all ingredients from the menu, checkboxes, copy button.
- Save plan form → `POST /api/requests`. History table saved in `localStorage`.

### AI Chat & `admin.html` — Server Features
- Floating AI chat on every page. Reads user goal, calories, diet, allergies from `localStorage` (`plate_context`).
- Server removes allergy dishes before asking Gemini. If no key, local helper answers using the same dishes.
- `admin.html` (link only in footer, not in top menu):
  - Top numbers: total dishes, total requests, average calories.
  - Block 1: list of user requests (`GET /api/requests`).
  - Block 2: add dish form with live card preview (`POST /api/dishes`).
  - Block 3: dish list with Delete button (`DELETE /api/dishes/:id`).
  - If `ADMIN_PASSWORD` is set, asks for password in a modal.

---

## 3. Live Demo cues (3:00–5:00)
*(Open tabs: `localhost:3000/`, `planner.html`, `admin.html`, and DevTools → Network.)*

1. **Load dishes:** refresh `index.html` → show `GET /api/dishes` (`200`, 22 items). Try search + filter.
2. **Wrong form input:** scroll to `#consult` → type name `A` and contact `abc` → click Send → show error message. (Note: server also returns `400` if bypassed.)
3. **Good form input:** type name `Alina`, contact `alina@example.com` → click Send → show success + `POST /api/requests` (`201`).
4. **Admin check:** open `admin.html` → show new request from `Alina`.
5. **Add dish:** fill form (ex: `Quinoa Bowl`, `420` kcal, `22` P / `14` F / `48` C, `320` g, `15` min) → point at live preview → save (`201`).
6. **Show & delete:** open `catalog.html`, find `Quinoa Bowl` → go back to `admin.html`, click Delete (`204`).

---

## 4. Q&A quick cues (5:00–15:00)

- **Save form route / empty name:** `server.ts:316` (`POST /api/requests`). Client checks first (`form.js:44`). Server checks again and returns `400` with JSON error.
- **`req.params`, `req.query`, `req.body`:**
  - `req.params`: URL id → `server.ts:152` (`GET /api/dishes/:id`), `server.ts:285` (`DELETE`).
  - `req.query`: filters after `?` → `server.ts:108` (`GET /api/dishes`).
  - `req.body`: JSON data sent by client → `server.ts:172`, `316`, `386`.
- **SQL placeholders / SQL injection:** `server/store.ts:169, 186, 229, 271` use `$1, $2, ...`. User text is sent separately from SQL code, so users cannot break or change the query.
- **Show my 2 tables / column types:** `database/schema.sql`. `dishes` and `requests`. `SERIAL` for auto ID, `VARCHAR` for short text, `TEXT` for long recipe, `INTEGER` + `CHECK` for calories/macros, `TEXT[]` for tags, `JSONB` for chosen menu, `TIMESTAMPTZ` for date.
- **Secrets & DB password:** kept in `.env` (in `.gitignore`) and Vercel settings, never in GitHub. `.env.example` has only empty names (`DATABASE_URL`, `GEMINI_API_KEY`, `ADMIN_PASSWORD`). `server/db.ts` reads env vars on server only. `ADMIN_PASSWORD` checked with `timingSafeEqual` (`server.ts:43, 50`).
- **`await` & `response.ok`:** `await` waits for `fetch()` without freezing the page (`common.js:444`). `fetch()` does not stop on `400`/`500`, so `response.ok` checks if status is `200–299`.
- **If server is stopped:** form and admin show an error toast (`catch` block). Dish catalog falls back to `public/data/dishes.json` (`common.js:444`).
- **XSS safety:** zero `innerHTML`, `outerHTML`, `document.write`, or `onclick=`. Everything uses `createElement` and `textContent`.
- **Midterm fix:** hero photo was too dark in light mode → added `images/salmon-light.jpg` and CSS swap via `body.light` (`index.html:66-67`, `styles.css:369-371`).
- **What is saved where:**
  - `localStorage`: theme (`plate_theme`), user context (`plate_context`), water (`plate_water_YYYY-MM-DD`), history (`plate_history`).
  - `sessionStorage`: admin token (`plate_admin_token`).
  - PostgreSQL: `dishes` (22 real rows) and `requests` (saved plans and forms).
- **Calories & BMI math:** `planner.js:231, 324, 353`. BMR: `10*w + 6.25*h - 5*a + (5 or -161)`. Water: `max(1.5, w * 0.03)`.
- **Menu builder (Pin & Swap):** `planner.js:377, 386, 620`. Keeps pinned dishes, tries 50 random combos without repeats, picks closest to calorie goal, scales portions `0.7–1.5`.
- **AI chat:** `common.js:154`, `server.ts:386`, `server/nutritionAi.ts:75, 167`. Sends `plate_context` + last 8 messages. Uses Gemini `gemini-3.5-flash-lite`; if no key or error, local function replies with real dishes.
- **Theme & SVG charts:** RGB colors in `styles.css`, small script at top of `<body>` sets theme before paint (no flash). SVG circles use `stroke-dasharray` (`dish.js:54`, `recipe-modal.js:13`, `planner.js:268`).
- **Cooking mode:** `dish.js:125, 163, 200`. Reads `?id=`, scales nutrition, copies only unchecked ingredients, tracks recipe step progress bar.
