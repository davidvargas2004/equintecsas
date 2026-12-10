import { NextRequest } from "next/server";
import { ApiError, handleApiRequest } from "@/backend/api/handle-api-request";
import { requirePermission } from "@/backend/services/auth-service";
import { createInventoryMovement } from "@/backend/services/inventory-write-service";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  return handleApiRequest("create inventory movement", async () => {
    await requirePermission(request, "inventory.manage");
    const body = await request.json();
    if (!body || typeof body !== "object") throw new ApiError("Cuerpo JSON requerido", 400, "VALIDATION_ERROR");
    return createInventoryMovement({
      inventoryItemId: body.inventoryItemId,
      projectId: body.projectId ?? null,
      movementType: body.movementType,
      quantity: body.quantity,
      unitCost: body.unitCost,
      reference: body.reference ?? null,
      actor: body.actor,
      recipient: body.recipient ?? null,
      notes: body.notes ?? null,
    });
  });
}
