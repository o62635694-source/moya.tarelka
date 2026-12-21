import fs from 'node:fs/promises';
import path from 'node:path';
import { isPostgresConfigured, pool } from './db.ts';

export interface Dish {
  id: number;
  name: string;
  weight: number;
  liquid: boolean;
  kcal: number;
  p: number;
  f: number;
  c: number;
  prep_time: number;
  ingredients: string;
  recipe: string;
  meals: string[];
  diets: string[];
  allergens: string[];
  img: string | null;
}

export interface PlanRequest {
  id: number;
  user_name: string;
  contact: string;
  goal: string;
  calories: number | null;
  diet: string;
  allergies: string[];
  selected_menu: Array<{ slot: string; id?: number; name: string; kcal: number }>;
  comment: string;
  created_at: string;
}

const DISH_COLUMNS =
  'id, name, weight, liquid, kcal, p, f, c, prep_time, ingredients, recipe, meals, diets, allergens, img';

const REQUEST_COLUMNS =
  'id, user_name, contact, goal, calories, diet, allergies, selected_menu, comment, created_at';

function mapDishRow(row: Record<string, unknown>): Dish {
  return {
    id: Number(row.id),
    name: String(row.name),
    weight: Number(row.weight),
    liquid: Boolean(row.liquid),
    kcal: Number(row.kcal),
    p: Number(row.p),
    f: Number(row.f),
    c: Number(row.c),
    prep_time: Number(row.prep_time),
    ingredients: String(row.ingredients),
    recipe: String(row.recipe),
    meals: Array.isArray(row.meals) ? row.meals.map(String) : [],
    diets: Array.isArray(row.diets) ? row.diets.map(String) : [],
    allergens: Array.isArray(row.allergens) ? row.allergens.map(String) : [],
    img: row.img ? String(row.img) : null,
  };
}

function mapRequestRow(row: Record<string, unknown>): PlanRequest {
  const createdAt =
    row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? '');
  return {
    id: Number(row.id),
    user_name: String(row.user_name),
    contact: String(row.contact),
    goal: String(row.goal),
    calories: row.calories === null || row.calories === undefined ? null : Number(row.calories),
    diet: String(row.diet),
    allergies: Array.isArray(row.allergies) ? row.allergies.map(String) : [],
    selected_menu: Array.isArray(row.selected_menu)
      ? (row.selected_menu as PlanRequest['selected_menu'])
      : [],
    comment: String(row.comment ?? ''),
    created_at: createdAt,
  };
}

// --- JSON fallback (used only when DATABASE_URL / PGHOST is not configured) ---
const SEED_DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_DIR = process.env.VERCEL ? path.join('/tmp', 'moya-tarelka-data') : SEED_DATA_DIR;
const SEED_DISHES_FILE = path.join(SEED_DATA_DIR, 'dishes.json');
const DISHES_FILE = path.join(DATA_DIR, 'dishes.json');
const REQUESTS_FILE = path.join(DATA_DIR, 'requests.json');

let dishesCache: Dish[] | null = null;
let requestsCache: PlanRequest[] | null = null;
let tempCounter = 0;
const writeQueues = new Map<string, Promise<void>>();

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

function enqueueWrite(filePath: string, task: () => Promise<void>): Promise<void> {
  const prev = writeQueues.get(filePath) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  writeQueues.set(filePath, next);
  return next;
}

async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await ensureDataDir();
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.${process.pid}.${++tempCounter}.tmp`;
  try {
    await fs.writeFile(tmpPath, payload, 'utf-8');
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.unlink(tmpPath).catch(() => undefined);
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EROFS' || code === 'EACCES') {
      console.warn('Read-only filesystem detected; keeping changes in memory only.');
      return;
    }
    throw err;
  }
}

async function readDishesJson(): Promise<Dish[]> {
  if (dishesCache !== null) return dishesCache;
  const candidates = DISHES_FILE === SEED_DISHES_FILE ? [DISHES_FILE] : [DISHES_FILE, SEED_DISHES_FILE];
  for (const filePath of candidates) {
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        dishesCache = parsed;
        return dishesCache;
      }
    } catch {
      // try next candidate
    }
  }
  dishesCache = [];
  return dishesCache;
}

async function readRequestsJson(): Promise<PlanRequest[]> {
  if (requestsCache !== null) return requestsCache;
  try {
    const raw = await fs.readFile(REQUESTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    requestsCache = Array.isArray(parsed) ? parsed : [];
  } catch {
    requestsCache = [];
  }
  return requestsCache;
}

// --- Public storage API (PostgreSQL with $1, $2 placeholders) ---
export { isPostgresConfigured };

export async function getAllDishes(): Promise<Dish[]> {
  if (pool) {
    try {
      const result = await pool.query(`SELECT ${DISH_COLUMNS} FROM dishes ORDER BY id ASC`);
      return result.rows.map(mapDishRow);
    } catch (error) {
      console.error('DB getAllDishes failed:', error);
      throw new Error('Database read error', { cause: error });
    }
  }
  return readDishesJson();
}

export async function getDishById(id: number): Promise<Dish | undefined> {
  if (pool) {
    try {
      const result = await pool.query(
        `SELECT ${DISH_COLUMNS} FROM dishes WHERE id = $1`,
        [id],
      );
      return result.rows[0] ? mapDishRow(result.rows[0]) : undefined;
    } catch (error) {
      console.error('DB getDishById failed:', error);
      throw new Error('Database read error', { cause: error });
    }
  }
  const dishes = await readDishesJson();
  return dishes.find((d) => d.id === id);
}

export async function addDish(input: Omit<Dish, 'id'>): Promise<Dish> {
  if (pool) {
    try {
      const result = await pool.query(
        `INSERT INTO dishes (name, weight, liquid, kcal, p, f, c, prep_time, ingredients, recipe, meals, diets, allergens, img)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING ${DISH_COLUMNS}`,
        [
          input.name,
          input.weight,
          input.liquid,
          input.kcal,
          input.p,
          input.f,
          input.c,
          input.prep_time,
          input.ingredients,
          input.recipe,
          input.meals,
          input.diets,
          input.allergens,
          input.img,
        ],
      );
      return mapDishRow(result.rows[0]);
    } catch (error) {
      console.error('DB addDish failed:', error);
      throw new Error('Database write error', { cause: error });
    }
  }

  let created!: Dish;
  await enqueueWrite(DISHES_FILE, async () => {
    const dishes = await readDishesJson();
    const nextId = dishes.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    created = { id: nextId, ...input };
    const updated = [...dishes, created];
    await atomicWriteJson(DISHES_FILE, updated);
    dishesCache = updated;
  });
  return created;
}

export async function removeDish(id: number): Promise<boolean> {
  if (pool) {
    try {
      const result = await pool.query('DELETE FROM dishes WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      console.error('DB removeDish failed:', error);
      throw new Error('Database delete error', { cause: error });
    }
  }

  let removed = false;
  await enqueueWrite(DISHES_FILE, async () => {
    const dishes = await readDishesJson();
    const exists = dishes.some((d) => d.id === id);
    if (!exists) {
      removed = false;
      return;
    }
    const updated = dishes.filter((d) => d.id !== id);
    await atomicWriteJson(DISHES_FILE, updated);
    dishesCache = updated;
    removed = true;
  });
  return removed;
}

export async function getAllRequests(): Promise<PlanRequest[]> {
  if (pool) {
    try {
      const result = await pool.query(
        `SELECT ${REQUEST_COLUMNS} FROM requests ORDER BY id DESC`,
      );
      return result.rows.map(mapRequestRow);
    } catch (error) {
      console.error('DB getAllRequests failed:', error);
      throw new Error('Database read error', { cause: error });
    }
  }
  return readRequestsJson();
}

export async function addRequest(
  input: Omit<PlanRequest, 'id' | 'created_at'>,
): Promise<PlanRequest> {
  if (pool) {
    try {
      const result = await pool.query(
        `INSERT INTO requests (user_name, contact, goal, calories, diet, allergies, selected_menu, comment)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
         RETURNING ${REQUEST_COLUMNS}`,
        [
          input.user_name,
          input.contact,
          input.goal,
          input.calories,
          input.diet,
          input.allergies,
          JSON.stringify(input.selected_menu),
          input.comment,
        ],
      );
      return mapRequestRow(result.rows[0]);
    } catch (error) {
      console.error('DB addRequest failed:', error);
      throw new Error('Database write error', { cause: error });
    }
  }

  let created!: PlanRequest;
  await enqueueWrite(REQUESTS_FILE, async () => {
    const requests = await readRequestsJson();
    const nextId = requests.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    created = {
      id: nextId,
      ...input,
      created_at: new Date().toISOString(),
    };
    const updated = [created, ...requests];
    await atomicWriteJson(REQUESTS_FILE, updated);
    requestsCache = updated;
  });
  return created;
}
