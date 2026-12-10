import { NextRequest } from "next/server";
import { handleApiRequest } from "@/backend/api/handle-api-request";
import { requireUser } from "@/backend/services/auth-service";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  return handleApiRequest("current user", () => requireUser(request));
}
