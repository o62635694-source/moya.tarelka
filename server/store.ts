import fs from 'node:fs/promises';
import path from 'node:path';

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

export async function getAllDishes(): Promise<Dish[]> {
  if (dishesCache !== null) {
    return dishesCache;
  }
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

export async function getDishById(id: number): Promise<Dish | undefined> {
  const dishes = await getAllDishes();
  return dishes.find((d) => d.id === id);
}

export async function addDish(input: Omit<Dish, 'id'>): Promise<Dish> {
  let created!: Dish;
  await enqueueWrite(DISHES_FILE, async () => {
    const dishes = await getAllDishes();
    const nextId = dishes.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    created = { id: nextId, ...input };
    const updated = [...dishes, created];
    await atomicWriteJson(DISHES_FILE, updated);
    dishesCache = updated;
  });
  return created;
}

export async function removeDish(id: number): Promise<boolean> {
  let removed = false;
  await enqueueWrite(DISHES_FILE, async () => {
    const dishes = await getAllDishes();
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
  if (requestsCache !== null) {
    return requestsCache;
  }
  try {
    const raw = await fs.readFile(REQUESTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    requestsCache = Array.isArray(parsed) ? parsed : [];
  } catch {
    requestsCache = [];
  }
  return requestsCache;
}

export async function addRequest(
  input: Omit<PlanRequest, 'id' | 'created_at'>,
): Promise<PlanRequest> {
  let created!: PlanRequest;
  await enqueueWrite(REQUESTS_FILE, async () => {
    const requests = await getAllRequests();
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
