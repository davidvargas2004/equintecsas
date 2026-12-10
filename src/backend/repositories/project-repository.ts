import type { QueryResultRow } from "pg";
import type { ProjectRecord } from "@/backend/domain/entities";
import { query } from "./postgres";

type ProjectRow = QueryResultRow & ProjectRecord;

export function findProjects(): Promise<ProjectRow[]> {
  return query<ProjectRow>(`
    SELECT
      p.id,
      p.name,
      p.client_id::text AS "clientId",
      c.name AS "clientName",
      p.current_stage_index AS "stageIndex",
      s.name AS "stageName",
      p.delivery_date::text AS "deliveryDate",
      p.status,
      p.contract_value::double precision AS "contractValue",
      p.advance_paid::double precision AS "advancePaid",
      p.expected_advance_pct::double precision AS "expectedAdvancePct",
      p.budget::double precision,
      p.labor_cost::double precision AS "laborCost",
      p.assembly_code AS "assemblyCode"
    FROM projects AS p
    INNER JOIN clients AS c ON c.id = p.client_id
    INNER JOIN production_stages AS s ON s.stage_index = p.current_stage_index
    ORDER BY p.created_at DESC, p.id
  `);
}
