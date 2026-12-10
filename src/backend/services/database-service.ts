import { query } from "@/backend/repositories/postgres";

export async function checkDatabaseConnection(): Promise<void> {
  await query("SELECT 1");
}
