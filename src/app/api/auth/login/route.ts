import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { login } from "@/backend/services/auth-service";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  return handleApiRequest("login", async () => {
    const body = await request.json();
    if (typeof body.email !== "string" || typeof body.password !== "string") {
      throw new ApiError("Email y contraseña son requeridos", 400, "VALIDATION_ERROR");
    }
    return login(body.email, body.password, request.headers.get("x-forwarded-for") ?? undefined, request.headers.get("user-agent") ?? undefined);
  });
}
