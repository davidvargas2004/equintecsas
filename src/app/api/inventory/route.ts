import { handleApiRequest } from "@/backend/api/handle-api-request";
import { listActiveInventoryItems } from "@/backend/services/inventory-service";

export const runtime = "nodejs";

export function GET() {
  return handleApiRequest("list inventory", listActiveInventoryItems);
}
