import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { refreshSession } from "@/backend/services/auth-service";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  return handleApiRequest("refresh session", async () => {
    const body = await request.json();
    if (typeof body.refreshToken !== "string") throw new ApiError("Refresh token requerido", 400, "VALIDATION_ERROR");
    return refreshSession(body.refreshToken, request.headers.get("x-forwarded-for") ?? undefined, request.headers.get("user-agent") ?? undefined);
  });
}
