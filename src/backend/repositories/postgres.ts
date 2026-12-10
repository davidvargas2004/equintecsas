import { Pool } from "pg";
import type { QueryResultRow } from "pg";
import { getEnvironment } from "@/backend/config/environment";

const globalForPostgres = globalThis as typeof globalThis & {
  equintecPostgresPool?: Pool;
};

function getPool(): Pool {
  if (globalForPostgres.equintecPostgresPool) {
    return globalForPostgres.equintecPostgresPool;
  }

  const environment = getEnvironment();

  const pool = new Pool({
    host: environment.database.host,
    port: environment.database.port,
    database: environment.database.name,
    user: environment.database.user,
    password: environment.database.password,
    max: 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });

  pool.on("error", (error) => {
    console.error("Unexpected idle PostgreSQL client error", error);
  });

  globalForPostgres.equintecPostgresPool = pool;
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  const result = await getPool().query<T>(text, values);
  return result.rows;
}

export async function withTransaction<T>(
  operation: (client: import("pg").PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
