import { handleApiRequest } from "@/backend/api/handle-api-request";
import { checkDatabaseConnection } from "@/backend/services/database-service";

export const runtime = "nodejs";

export function GET() {
  return handleApiRequest("database readiness check", async () => {
    await checkDatabaseConnection();
    return { status: "ready", database: "ready" };
  });
}
