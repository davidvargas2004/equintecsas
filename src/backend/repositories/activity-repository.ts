import type { QueryResultRow } from "pg";
import type { ActivityRecord } from "@/backend/domain/entities";
import { query } from "./postgres";

type ActivityRow = QueryResultRow & ActivityRecord;

export function findRecentActivities(limit: number): Promise<ActivityRow[]> {
  return query<ActivityRow>(
    `
      SELECT
        a.id::text AS id,
        a.project_id AS "projectId",
        p.name AS "projectName",
        a.actor,
        a.tag,
        a.description,
        a.created_at::text AS "createdAt"
      FROM activities AS a
      LEFT JOIN projects AS p ON p.id = a.project_id
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT $1
    `,
    [limit],
  );
}
