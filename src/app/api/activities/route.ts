import { handleApiRequest } from "@/backend/api/handle-api-request";
import { listRecentActivities } from "@/backend/services/activity-service";

export const runtime = "nodejs";

export function GET() {
  return handleApiRequest("list recent activities", listRecentActivities);
}
