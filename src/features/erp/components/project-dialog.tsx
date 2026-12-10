"use client";

import { FormEvent, useState } from "react";
import { ApiClient } from "../lib/api-client";

export type NewProjectInput = {
  id: string;
  name: string;
  clientId: string;
  assemblyCode: string;
  deliveryDate: string | null;
  contractValue: number;
  advancePaid: number;
  expectedAdvancePct: number;
  budget: number;
};

type Props = {
  clients: ApiClient[];
  onClose: () => void;
  onCreate: (input: NewProjectInput) => Promise<void>;
};

export function ProjectDialog({ clients, onClose, onCreate }: Props) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      await onCreate({
        id: String(form.get("id")).trim(),
        name: String(form.get("name")).trim(),
        clientId: String(form.get("clientId")),
        assemblyCode: String(form.get("assemblyCode")).trim(),
        deliveryDate: String(form.get("deliveryDate")) || null,
        contractValue: Number(form.get("contractValue") || 0),
        advancePaid: Number(form.get("advancePaid") || 0),
        expectedAdvancePct: Number(form.get("expectedAdvancePct") || 0),
        budget: Number(form.get("budget") || 0),
      });
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "No se pudo crear el proyecto.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="dialog-backdrop">
      <section className="form-dialog form-dialog-wide" role="dialog" aria-modal="true" aria-labelledby="project-title">
        <div className="dialog-heading">
          <div>
            <h2 id="project-title">Crear proyecto</h2>
            <p>El registro se guardará en el backend y comenzará en Diseño e Ingeniería.</p>
          </div>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <form className="dialog-form" onSubmit={submit}>
          <div className="dialog-field-grid">
            <label>
              Código del proyecto
              <input name="id" required placeholder="PRJ-2026-04" />
            </label>
            <label>
              Código de ensamble
              <input name="assemblyCode" required placeholder="NE-2026-004" />
            </label>
            <label className="dialog-field-full">
              Nombre del proyecto
              <input name="name" required />
            </label>
            <label className="dialog-field-full">
              Cliente
              <select name="clientId" required defaultValue="">
                <option value="" disabled>Selecciona un cliente</option>
                {clients.map((client) => <option value={client.id} key={client.id}>{client.name}</option>)}
              </select>
              {!clients.length && <small>No hay clientes disponibles. Crea un cliente desde el backend antes de continuar.</small>}
            </label>
            <label>
              Fecha de entrega
              <input name="deliveryDate" type="date" />
            </label>
            <label>
              Valor del contrato (COP)
              <input name="contractValue" type="number" min="0" step="1000" defaultValue="0" />
            </label>
            <label>
              Anticipo recibido (COP)
              <input name="advancePaid" type="number" min="0" step="1000" defaultValue="0" />
            </label>
            <label>
              Meta de anticipo (%)
              <input name="expectedAdvancePct" type="number" min="0" max="100" step="0.01" defaultValue="0" />
            </label>
            <label>
              Presupuesto (COP)
              <input name="budget" type="number" min="0" step="1000" defaultValue="0" />
            </label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>Cancelar</button>
            <button className="button button-primary" type="submit" disabled={submitting || !clients.length}>
              {submitting ? "Guardando..." : "Crear proyecto"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
