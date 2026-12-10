import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { requirePermission } from "@/backend/services/auth-service";
import { withTransaction } from "@/backend/repositories/postgres";

export const runtime = "nodejs";

export function GET() {
  return handleApiRequest("list clients", async () => {
    const { query } = await import("@/backend/repositories/postgres");
    return query(
      `SELECT id::text AS id, name, created_at::text AS "createdAt", updated_at::text AS "updatedAt"
       FROM clients ORDER BY name`,
    );
  });
}

export function POST(request: NextRequest) {
  return handleApiRequest("create client", async () => {
    const user = await requirePermission(request, "clients.manage");
    const body = await request.json();
    if (typeof body.name !== "string" || !body.name.trim()) {
      throw new ApiError("name es requerido", 400, "VALIDATION_ERROR");
    }
    return withTransaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO clients (name) VALUES (btrim($1))
         RETURNING id::text AS id, name, created_at::text AS "createdAt"`,
        [body.name],
      );
      await client.query(
        `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary)
         VALUES ($1, 'create', 'client', $2::text, 'Cliente creado')`,
        [user.id, inserted.rows[0].id],
      );
      return inserted.rows[0];
    });
  });
}
