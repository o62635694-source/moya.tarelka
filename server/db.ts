import pg, { type PoolConfig } from 'pg';

const { Pool } = pg;
type PgPool = InstanceType<typeof Pool>;

const rawConnectionString = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
const hasDiscreteConfig = Boolean(process.env.PGHOST && process.env.PGUSER && process.env.PGDATABASE);

export const isPostgresConfigured = Boolean(rawConnectionString || hasDiscreteConfig);

function shouldUseSsl(connectionString: string, host?: string): boolean {
  const target = (host || '').toLowerCase();
  if (connectionString) {
    try {
      const parsed = new URL(connectionString);
      const hostname = parsed.hostname.toLowerCase();
      if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
        return false;
      }
      if (parsed.searchParams.get('sslmode') === 'disable') {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
  if (!target || target === 'localhost' || target === '127.0.0.1' || target === '::1') {
    return false;
  }
  return true;
}

function buildPoolConfig(): PoolConfig {
  if (rawConnectionString) {
    return {
      connectionString: rawConnectionString,
      ssl: shouldUseSsl(rawConnectionString) ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    };
  }

  return {
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT) || 5432,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    ssl: shouldUseSsl('', process.env.PGHOST) ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  };
}

// Pool connects lazily on the first query (no startup probe).
export const pool: PgPool | null = isPostgresConfigured ? new Pool(buildPoolConfig()) : null;
