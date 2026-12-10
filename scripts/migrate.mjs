import fs from "node:fs";
import path from "node:path";
import pg from "pg";

function loadEnvFile(fileName) {
  if (!fs.existsSync(fileName)) return;
  for (const line of fs.readFileSync(fileName, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }
}

loadEnvFile(path.resolve(".env"));

for (const name of ["POSTGRES_DB", "POSTGRES_USER", "POSTGRES_PASSWORD"]) {
  if (!process.env[name]?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

const port = Number(process.env.POSTGRES_PORT ?? "5432");
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("POSTGRES_PORT must be an integer between 1 and 65535");
}

const pool = new pg.Pool({
  host: process.env.POSTGRES_HOST ?? "localhost",
  port,
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
});

try {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)");
  const directory = path.resolve("data/migrations");
  const files = fs.readdirSync(directory).filter((name) => name.endsWith(".sql")).sort();

  for (const fileName of files) {
    const exists = await pool.query("SELECT 1 FROM schema_migrations WHERE name = $1", [fileName]);
    if (exists.rowCount > 0) {
      console.log(`skip ${fileName}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(directory, fileName), "utf8");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [fileName]);
      await client.query("COMMIT");
      console.log(`applied ${fileName}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
} finally {
  await pool.end();
}
