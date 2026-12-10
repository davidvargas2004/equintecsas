import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { changePassword } from "@/backend/services/auth-service";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  return handleApiRequest("change password", async () => {
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) throw new ApiError("Sesión requerida", 401, "UNAUTHORIZED");
    const body = await request.json();
    if (typeof body.currentPassword !== "string" || typeof body.newPassword !== "string") {
      throw new ApiError("Contraseña actual y nueva son requeridas", 400, "VALIDATION_ERROR");
    }
    return changePassword(authorization.slice(7), body.currentPassword, body.newPassword);
  });
}
