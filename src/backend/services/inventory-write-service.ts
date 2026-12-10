import { ApiError } from "@/backend/api/handle-api-request";
import { withTransaction } from "@/backend/repositories/postgres";

type InventoryMovementInput = {
  inventoryItemId: string;
  projectId?: string | null;
  movementType: "entry" | "exit" | "loan" | "return" | "adjustment_in" | "adjustment_out";
  quantity: number;
  unitCost?: number;
  reference?: string | null;
  actor: string;
  recipient?: string | null;
  notes?: string | null;
};

export async function createInventoryMovement(input: InventoryMovementInput) {
  if (!input.inventoryItemId?.trim()) throw new ApiError("inventoryItemId es requerido", 400, "VALIDATION_ERROR");
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) throw new ApiError("quantity debe ser mayor que cero", 400, "VALIDATION_ERROR");
  if (!input.actor?.trim()) throw new ApiError("actor es requerido", 400, "VALIDATION_ERROR");
  if (input.unitCost !== undefined && (!Number.isFinite(input.unitCost) || input.unitCost < 0)) {
    throw new ApiError("unitCost no puede ser negativo", 400, "VALIDATION_ERROR");
  }

  return withTransaction(async (client) => {
    const insert = await client.query(
      `INSERT INTO inventory_movements
       (inventory_item_id, project_id, movement_type, quantity, unit_cost, reference, actor, recipient, notes)
       VALUES ($1, NULLIF($2, ''), $3, $4, $5, NULLIF($6, ''), $7, NULLIF($8, ''), NULLIF($9, ''))
       RETURNING id, inventory_item_id AS "inventoryItemId", movement_type AS "movementType",
                 quantity::double precision, unit_cost::double precision AS "unitCost", created_at::text AS "createdAt"`,
      [
        input.inventoryItemId,
        input.projectId ?? null,
        input.movementType,
        input.quantity,
        input.unitCost ?? 0,
        input.reference ?? null,
        input.actor,
        input.recipient ?? null,
        input.notes ?? null,
      ],
    );

    const balance = await client.query(
      "SELECT stock::double precision FROM inventory_items WHERE id = $1",
      [input.inventoryItemId],
    );
    if (balance.rowCount !== 1) throw new Error("Inventario no encontrado después del movimiento");

    await client.query(
      `INSERT INTO audit_events (user_id, action, entity_type, entity_id, summary)
       VALUES (NULL, 'inventory_movement', 'inventory', $1::text, $2)`,
      [input.inventoryItemId, `Movimiento ${input.movementType} registrado para ${input.inventoryItemId}`],
    );
    return { ...insert.rows[0], balance: balance.rows[0].stock };
  });
}
