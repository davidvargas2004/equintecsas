"use client";

import { FormEvent, useState } from "react";
import type { Material, Project } from "../types";

export type InventoryMovementInput = {
  inventoryItemId: string;
  projectId: string;
  movementType: "entry" | "exit" | "loan" | "return" | "adjustment_in" | "adjustment_out";
  quantity: number;
  unitCost: number;
  reference: string;
  recipient: string;
  notes: string;
};

type Props = {
  inventory: Material[];
  projects: Project[];
  onClose: () => void;
  onCreate: (input: InventoryMovementInput) => Promise<void>;
};

export function InventoryMovementDialog({ inventory, projects, onClose, onCreate }: Props) {
  const [movementType, setMovementType] = useState<InventoryMovementInput["movementType"]>("entry");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      await onCreate({
        inventoryItemId: String(form.get("inventoryItemId")),
        projectId: String(form.get("projectId") ?? ""),
        movementType,
        quantity: Number(form.get("quantity")),
        unitCost: Number(form.get("unitCost") || 0),
        reference: String(form.get("reference") ?? "").trim(),
        recipient: String(form.get("recipient") ?? "").trim(),
        notes: String(form.get("notes") ?? "").trim(),
      });
    } catch (movementError) {
      setError(movementError instanceof Error ? movementError.message : "No se pudo registrar el movimiento.");
    } finally {
      setSubmitting(false);
    }
  }

  const recipientRequired = movementType === "loan" || movementType === "return";

  return (
    <div className="dialog-backdrop">
      <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="movement-title">
        <div className="dialog-heading">
          <div>
            <h2 id="movement-title">Registrar movimiento</h2>
            <p>El inventario se actualizará en PostgreSQL dentro de una transacción.</p>
          </div>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <form className="dialog-form" onSubmit={submit}>
          <label>
            Artículo
            <select name="inventoryItemId" required defaultValue="">
              <option value="" disabled>Selecciona un artículo</option>
              {inventory.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.stock} {item.unit}</option>)}
            </select>
          </label>
          <label>
            Tipo de movimiento
            <select value={movementType} onChange={(event) => setMovementType(event.target.value as InventoryMovementInput["movementType"])}>
              <option value="entry">Entrada</option>
              <option value="exit">Salida</option>
              <option value="loan">Préstamo de herramienta</option>
              <option value="return">Devolución</option>
              <option value="adjustment_in">Ajuste de entrada</option>
              <option value="adjustment_out">Ajuste de salida</option>
            </select>
          </label>
          <div className="dialog-field-grid">
            <label>
              Cantidad
              <input name="quantity" type="number" min="0.001" step="0.001" required />
            </label>
            <label>
              Costo unitario (COP)
              <input name="unitCost" type="number" min="0" step="1000" defaultValue="0" />
            </label>
            <label className="dialog-field-full">
              Proyecto (opcional)
              <select name="projectId" defaultValue="">
                <option value="">Sin proyecto asociado</option>
                {projects.map((project) => <option value={project.id} key={project.id}>{project.name} · {project.id}</option>)}
              </select>
            </label>
            <label className="dialog-field-full">
              Responsable / destinatario{recipientRequired ? " *" : ""}
              <input name="recipient" required={recipientRequired} />
            </label>
            <label className="dialog-field-full">
              Referencia
              <input name="reference" placeholder="Factura, orden o comprobante" />
            </label>
            <label className="dialog-field-full">
              Notas
              <input name="notes" />
            </label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>Cancelar</button>
            <button className="button button-primary" type="submit" disabled={submitting || !inventory.length}>
              {submitting ? "Guardando..." : "Registrar movimiento"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
