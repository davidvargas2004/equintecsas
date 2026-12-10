import { handleApiRequest } from "@/backend/api/handle-api-request";
import { checkDatabaseConnection } from "@/backend/services/database-service";

export const runtime = "nodejs";

export function GET() {
  return handleApiRequest("database health check", async () => {
    await checkDatabaseConnection();
    return { status: "ok", database: "connected" };
  });
}
