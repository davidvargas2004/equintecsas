import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { revokeSession } from "@/backend/services/auth-service";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  return handleApiRequest("logout", async () => {
    const body = await request.json();
    if (typeof body.refreshToken !== "string") throw new ApiError("Refresh token requerido", 400, "VALIDATION_ERROR");
    return revokeSession(body.refreshToken);
  });
}
