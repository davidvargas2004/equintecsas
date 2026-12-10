import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { requirePermission } from "@/backend/services/auth-service";
import { withTransaction } from "@/backend/repositories/postgres";
import { listProjects } from "@/backend/services/project-service";

export const runtime = "nodejs";

export function GET() {
  return handleApiRequest("list projects", listProjects);
}

export function POST(request: NextRequest) {
  return handleApiRequest("create project", async () => {
    const user = await requirePermission(request, "projects.manage");
    const body = await request.json();
    for (const field of ["id", "name", "assemblyCode"]) {
      if (typeof body[field] !== "string" || !body[field].trim()) {
        throw new ApiError(`${field} es requerido`, 400, "VALIDATION_ERROR");
      }
    }
    if (!Number.isInteger(Number(body.clientId)) || Number(body.clientId) < 1) {
      throw new ApiError("clientId es requerido", 400, "VALIDATION_ERROR");
    }
    const stageIndex = Number.isInteger(body.stageIndex) ? body.stageIndex : 0;
    if (stageIndex < 0 || stageIndex > 5) throw new ApiError("stageIndex debe estar entre 0 y 5", 400, "VALIDATION_ERROR");

    return withTransaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO projects
         (id, name, client_id, current_stage_index, delivery_date, status, contract_value,
          advance_paid, expected_advance_pct, budget, labor_cost, assembly_code)
         VALUES (btrim($1), btrim($2), $3, $4, $5, $6, $7, $8, $9, $10, $11, btrim($12))
         RETURNING id, name, client_id::text AS "clientId", current_stage_index AS "stageIndex",
                   delivery_date::text AS "deliveryDate", status`,
        [
          body.id, body.name, Number(body.clientId), stageIndex, body.deliveryDate ?? null,
          body.status ?? "planned", body.contractValue ?? 0, body.advancePaid ?? 0,
          body.expectedAdvancePct ?? 0, body.budget ?? 0, body.laborCost ?? 0, body.assemblyCode,
        ],
      );
      await client.query(
        `INSERT INTO project_stage_history (project_id, stage_index, notes, recorded_by)
         VALUES ($1, $2, 'Etapa inicial', $3)`,
        [inserted.rows[0].id, stageIndex, user.email],
      );
      await client.query(
        `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary)
         VALUES ($1, 'create', 'project', $2, 'Proyecto creado')`,
        [user.id, inserted.rows[0].id],
      );
      await client.query(
        `INSERT INTO activities (project_id, actor, tag, description)
         VALUES ($1, $2, 'Proyecto', 'Proyecto creado')`,
        [inserted.rows[0].id, user.email],
      );
      return inserted.rows[0];
    });
  });
}
