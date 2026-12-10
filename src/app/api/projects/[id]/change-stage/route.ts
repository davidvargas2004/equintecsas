import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { requirePermission } from "@/backend/services/auth-service";
import { withTransaction } from "@/backend/repositories/postgres";

export const runtime = "nodejs";

export function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return handleApiRequest("change project stage", async () => {
    const user = await requirePermission(request, "projects.manage");
    const { id } = await context.params;
    const body = await request.json();
    const stageIndex = Number(body.stageIndex);
    if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex > 5) {
      throw new ApiError("stageIndex debe estar entre 0 y 5", 400, "VALIDATION_ERROR");
    }

    return withTransaction(async (client) => {
      await client.query(
        `UPDATE project_stage_history SET completed_at = CURRENT_TIMESTAMP
         WHERE project_id = $1 AND completed_at IS NULL`,
        [id],
      );
      const updated = await client.query(
        `UPDATE projects SET current_stage_index = $1 WHERE id = $2
         RETURNING id, current_stage_index AS "stageIndex"`,
        [stageIndex, id],
      );
      if (updated.rowCount !== 1) throw new ApiError("Proyecto no encontrado", 404, "NOT_FOUND");
      await client.query(
        `INSERT INTO project_stage_history (project_id, stage_index, notes, recorded_by)
         VALUES ($1, $2, $3, $4)`,
        [id, stageIndex, body.notes ?? null, user.email],
      );
      await client.query(
        `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary)
         VALUES ($1, 'change_stage', 'project', $2, $3)`,
        [user.id, id, `Proyecto cambiado a etapa ${stageIndex}`],
      );
      await client.query(
        `INSERT INTO activities (project_id, actor, tag, description)
         VALUES ($1, $2, 'Etapa', $3)`,
        [id, user.email, `Cambio a etapa ${stageIndex}`],
      );
      return updated.rows[0];
    });
  });
}
