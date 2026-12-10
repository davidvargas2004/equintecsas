import type { QueryResultRow } from "pg";
import type { InventoryItemRecord } from "@/backend/domain/entities";
import { query } from "./postgres";

type InventoryItemRow = QueryResultRow & InventoryItemRecord;

export function findActiveInventoryItems(): Promise<InventoryItemRow[]> {
  return query<InventoryItemRow>(`
    SELECT
      id,
      code,
      name,
      item_type AS "itemType",
      unit,
      stock::double precision,
      min_stock::double precision AS "minStock",
      unit_cost::double precision AS "unitCost",
      active
    FROM inventory_items
    WHERE active = TRUE
    ORDER BY code
  `);
}
