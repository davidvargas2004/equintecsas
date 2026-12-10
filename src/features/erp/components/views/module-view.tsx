"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import {
  ArrowDownToLine,
  ArrowRight,
  Bot,
  Boxes,
  Check,
  Clock3,
  FileText,
  MessageCircle,
  Plus,
  Send,
  Wrench,
} from "lucide-react";
import { stages } from "../../data/demo-data";
import { formatCOP } from "../../lib/format";
import type { Material, ModuleId, Project } from "../../types";

type Props = {
  module: ModuleId;
  projects: Project[];
  materials: Material[];
  onNavigate: (module: ModuleId) => void;
  stageIndex?: number;
};

export function ModuleView({ module, projects, materials, onNavigate, stageIndex }: Props) {
  const [inventoryTab, setInventoryTab] = useState<"materials" | "tools">("materials");
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Hola, soy el asistente de planta. En esta vista puedes explorar cómo se integrará la captura operativa con el ERP." },
  ]);
  const [message, setMessage] = useState("");

  if (module === "projects") {
    return (
      <div className="module-stack">
        <div className="module-stat-row">
          <StatCard label="Proyectos activos" value={String(projects.length).padStart(2, "0")} detail="En producción" />
          <StatCard label="Valor contratado" value={formatCOP(projects.reduce((sum, item) => sum + item.contractValue, 0))} detail="Total de proyectos" />
          <StatCard label="Entregas próximas" value={String(projects.filter((item) => item.daysToDelivery < 12).length).padStart(2, "0")} detail="Próximos 12 días" />
        </div>
        <div className="panel">
          <PanelTitle title="Todos los proyectos" description="Estado y avance de fabricación" action="Filtros" />
          <div className="table-scroll">
            <table>
              <thead><tr><th>Proyecto</th><th>Etapa actual</th><th>Avance</th><th>Entrega</th><th>Adelanto</th><th /></tr></thead>
              <tbody>
                {projects.map((project) => {
                  const progress = Math.round(((project.stageIndex + 1) / stages.length) * 100);
                  const advance = Math.round((project.advancePaid / project.contractValue) * 100);
                  return (
                    <tr key={project.id}>
                      <td><div className="table-project"><span className="table-project-icon"><FileText size={16} /></span><span><strong>{project.name}</strong><small>{project.client} · {project.id}</small></span></div></td>
                      <td><span className="status-pill status-neutral">{stages[project.stageIndex]}</span></td>
                      <td><div className="table-progress"><span>{progress}%</span><i><b style={{ width: `${progress}%` }} /></i></div></td>
                      <td><span className={project.daysToDelivery < 12 ? "text-warning" : ""}>{project.daysToDelivery} días</span></td>
                      <td><span className={advance < project.expectedAdvancePct ? "text-warning" : "text-success"}>{advance}% <small>/ {project.expectedAdvancePct}%</small></span></td>
                      <td><button className="row-action" aria-label={`Ver ${project.name}`}><ArrowRight size={16} /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!projects.length && <EmptyState title="No se encontraron proyectos" text="Prueba con otro nombre, cliente o código." />}
          </div>
        </div>
        <div className="panel">
          <PanelTitle title="Flujo de producción" description="Seis etapas para cada proyecto" />
          <div className="stage-flow">{stages.map((stage, index) => <div className={`stage-flow-item ${index < 3 ? "stage-flow-done" : ""}`} key={stage}><span>{index < 3 ? <Check size={14} /> : index + 1}</span><strong>{stage}</strong></div>)}</div>
        </div>
      </div>
    );
  }

  if (module === "inventory") {
    return (
      <div className="module-stack">
        <div className="module-stat-row">
          <StatCard label="Referencias activas" value={String(materials.length + 4).padStart(2, "0")} detail="Materias y herramientas" />
          <StatCard label="Alertas de stock" value={String(materials.filter((item) => item.stock <= item.minStock).length).padStart(2, "0")} detail="Requieren reposición" tone="warning" />
          <StatCard label="Valor inventario" value={formatCOP(materials.reduce((sum, item) => sum + item.stock * item.unitCost, 0))} detail="Costo estimado" />
        </div>
        <div className="panel">
          <div className="panel-heading inventory-heading">
            <div><h3>Inventario de planta</h3><p>Consulta de existencias y estado actual</p></div>
            <div className="segmented-control">
              <button className={inventoryTab === "materials" ? "selected" : ""} onClick={() => setInventoryTab("materials")}><Image className="provider-icon" src="https://api.iconify.design/mdi/package-variant.svg?color=%23798f42" alt="" width={14} height={14} unoptimized /> Materia prima</button>
              <button className={inventoryTab === "tools" ? "selected" : ""} onClick={() => setInventoryTab("tools")}><Image className="provider-icon" src="https://api.iconify.design/mdi/tools.svg?color=%23798f42" alt="" width={14} height={14} unoptimized /> Herramientas</button>
            </div>
          </div>
          {inventoryTab === "materials" ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Insumo</th><th>Código</th><th>Existencia</th><th>Mínimo</th><th>Costo unitario</th><th>Estado</th></tr></thead>
                <tbody>
                  {materials.map((material) => {
                    const low = material.stock <= material.minStock;
                    return <tr key={material.id}>
                      <td><strong>{material.name}</strong><small className="table-subline">{material.id}</small></td>
                      <td><code>{material.code}</code></td>
                      <td><strong>{material.stock}</strong> <small>{material.unit}</small></td>
                      <td>{material.minStock} <small>{material.unit}</small></td>
                      <td>{formatCOP(material.unitCost)}</td>
                      <td><span className={`status-pill ${low ? "status-warning" : "status-success"}`}><i />{low ? "Reponer" : "Disponible"}</span></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="tool-grid">
              {[
                ["Pulidora DeWalt 7”", "HER-PUL01", "En bodega"],
                ["Equipo Soldadura MIG 250A", "HER-MIG02", "Prestada · Carlos Méndez"],
                ["Taladro Percutor Bosch", "HER-TAL03", "En bodega"],
                ["Compresor Industrial", "HER-COM04", "Prestada · Jhonatan Rojas"],
              ].map(([name, code, status]) => <div className="tool-card" key={code}><div className="tool-card-icon"><Wrench size={19} /></div><div><strong>{name}</strong><small>{code}</small></div><span className={`status-pill ${status.startsWith("En") ? "status-success" : "status-neutral"}`}><i />{status}</span></div>)}
            </div>
          )}
        </div>
        <div className="inline-notice"><span><ArrowDownToLine size={17} /></span><div><strong>Movimientos de inventario</strong><p>Las entradas y salidas quedarán conectadas al módulo de ensamble cuando se integre el backend.</p></div><button onClick={() => onNavigate("assistant")}>Ver asistente <ArrowRight size={15} /></button></div>
      </div>
    );
  }

  if (module === "assembly") {
    return (
      <div className="module-stack">
        <div className="module-stat-row">
          <StatCard label="Notas generadas" value="03" detail="Una por proyecto activo" />
          <StatCard label="Consumos registrados" value="07" detail="Materia prima y costos" />
          <StatCard label="Última actualización" value="Hoy" detail="Sincronización local demo" />
        </div>
        <div className="panel">
          <PanelTitle title="Notas de ensamble" description="Consolidado de costos asociado a cada orden de fabricación" />
          <div className="table-scroll">
            <table>
              <thead><tr><th>Código</th><th>Proyecto</th><th>Cliente</th><th>Etapa</th><th>Presupuesto</th><th>Estado</th><th /></tr></thead>
              <tbody>{projects.map((project) => <tr key={project.id}><td><code className="code-strong">{project.assemblyCode}</code></td><td><strong>{project.name}</strong><small className="table-subline">{project.id}</small></td><td>{project.client}</td><td>{stages[project.stageIndex]}</td><td>{formatCOP(project.budget)}</td><td><span className="status-pill status-success"><i />Activa</span></td><td><button className="row-action" aria-label="Abrir nota"><ArrowRight size={16} /></button></td></tr>)}</tbody>
            </table>
          </div>
          <div className="integration-note"><span className="integration-logo">S</span><p><strong>Exportación contable</strong><br />Estructura lista para integrar con Siigo, World Office o Helisa.</p><span className="status-pill status-neutral">Preparado</span></div>
        </div>
      </div>
    );
  }

  if (module === "accounting") {
    const total = projects.reduce((sum, project) => sum + project.contractValue, 0);
    const advances = projects.reduce((sum, project) => sum + project.advancePaid, 0);
    return (
      <div className="module-stack">
        <div className="module-stat-row">
          <StatCard label="Valor contratado" value={formatCOP(total)} detail="3 proyectos activos" />
          <StatCard label="Adelantos recibidos" value={formatCOP(advances)} detail="Recaudo acumulado" />
          <StatCard label="Por recaudar" value={formatCOP(total - advances)} detail="Saldo de contratos" tone="warning" />
        </div>
        <div className="dashboard-columns accounting-columns">
          <div className="panel">
            <PanelTitle title="Control financiero por proyecto" description="Seguimiento de presupuesto y anticipo" />
            <div className="accounting-project-list">{projects.map((project) => {
              const advance = Math.round((project.advancePaid / project.contractValue) * 100);
              return <article className="accounting-project" key={project.id}><div><div><strong>{project.client}</strong><span className="status-pill status-neutral">{project.id}</span></div><p>{project.name}</p></div><div className="accounting-numbers"><span>{formatCOP(project.advancePaid)} <small>de {formatCOP(project.contractValue)}</small></span><i><b style={{ width: `${advance}%` }} /></i><small>Anticipo recibido · {advance}%</small></div></article>;
            })}</div>
          </div>
          <div className="panel">
            <PanelTitle title="Fechas próximas" description="Compromisos de los próximos días" />
            <div className="deadline-list">
              {[
                ["10 DIC", "Certificación de emisiones NFPA-33", "Avianca", "Licencia"],
                ["11 DIC", "Pago nómina contratistas montaje", "C.I. Maxiflores", "Pago"],
                ["12 DIC", "Anexo garantía técnica 24 meses", "C.I. Maxiflores", "Licitación"],
              ].map(([date, title, client, type]) => <div className="deadline-item" key={title}><span className="deadline-date">{date}</span><span><strong>{title}</strong><small>{client}</small></span><span className="deadline-type">{type}</span></div>)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (module === "stages") {
    const activeStage = stageIndex ?? 2;
    return (
      <div className="module-stack">
        <div className="stage-welcome">
          <div className="stage-welcome-icon"><Clock3 size={21} /></div>
          <div><span>PORTAL DE PRODUCCIÓN · ETAPA {activeStage + 1}</span><h2>{stages[activeStage] ?? stages[0]}</h2><p>Consulta los proyectos asignados y registra el avance de tu proceso.</p></div>
          <button className="button button-primary"><Plus size={16} /> Registrar avance</button>
        </div>
        <div className="panel">
          <PanelTitle title="Proyectos asignados" description="Avance de trabajo en tu etapa" />
          <div className="stage-project-grid">
            {projects.filter((project) => project.stageIndex === activeStage).map((project) => <article className="stage-project-card" key={project.id}><div className="stage-card-top"><span className="status-pill status-warning"><i />En proceso</span><span className="stage-due"><Clock3 size={13} />{project.daysToDelivery} días</span></div><h3>{project.name}</h3><p>{project.client} · {project.id}</p><div className="stage-card-progress"><span>Avance de la orden</span><strong>{Math.round(((project.stageIndex + 1) / stages.length) * 100)}%</strong></div><div className="progress-track"><span style={{ width: `${Math.round(((project.stageIndex + 1) / stages.length) * 100)}%` }} /></div><button className="text-button">Ver detalle <ArrowRight size={14} /></button></article>)}
            {!projects.some((project) => project.stageIndex === activeStage) && <div className="empty-state"><Boxes size={23} /><strong>Sin proyectos asignados</strong><span>En esta demostración todavía no hay órdenes en esta etapa.</span></div>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="assistant-layout">
      <section className="panel chat-panel">
        <div className="chat-header"><div className="chat-bot-avatar"><Bot size={19} /></div><div><strong>Equintec · Asistente de planta</strong><span><i /> Interfaz de demostración</span></div><button className="chat-more">···</button></div>
        <div className="chat-messages">
          {messages.map((item, index) => <div className={`chat-message ${item.sender === "user" ? "chat-user" : ""}`} key={index}>{item.sender === "bot" && <span className="chat-mini-avatar"><Bot size={13} /></span>}<p>{item.text}<time>{item.sender === "bot" ? "Asistente · ahora" : "Tú · ahora"}</time></p></div>)}
        </div>
        <form className="chat-form" onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          const cleanMessage = message.trim();
          if (!cleanMessage) return;
          setMessages((current) => [...current, { sender: "user", text: cleanMessage }, { sender: "bot", text: "Mensaje recibido en la demostración. La conexión con WhatsApp y los servicios de IA se habilitará al integrar el backend." }]);
          setMessage("");
        }}>
          <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Escribe un reporte de planta..." aria-label="Mensaje para el asistente" />
          <button className="send-button" type="submit" aria-label="Enviar mensaje"><Send size={16} /></button>
        </form>
        <p className="demo-caption"><MessageCircle size={13} /> Los mensajes no se envían a ningún servicio en esta versión demo.</p>
      </section>
      <aside className="assistant-side">
        <div className="panel quick-prompts">
          <PanelTitle title="Pruebas rápidas" description="Ejemplos de captura operativa" />
          {[
            ["Salida de material", "Saqué 4 láminas calibre 16 para la cabina de Avianca"],
            ["Préstamo de herramienta", "Me llevé la pulidora DeWalt para el horno"],
            ["Entrada de factura", "Ingresaron 10 galones de pintura, factura 8821"],
          ].map(([title, sample]) => <button className="prompt-button" key={title} onClick={() => setMessage(sample)}><span><MessageCircle size={15} /></span><div><strong>{title}</strong><small>“{sample}”</small></div><ArrowRight size={14} /></button>)}
        </div>
        <div className="json-panel"><div className="json-panel-heading"><span><Bot size={16} /> Structured output</span><span>IA → ERP</span></div><pre>{JSON.stringify({ estado: "pendiente_de_integracion", canal: "asistente_planta", mensajes: messages.length - 1 }, null, 2)}</pre><div className="json-footer"><span className="status-dot" /> Respuesta estructurada lista para conectar</div></div>
        <div className="inline-notice"><span><Check size={16} /></span><div><strong>Preparado para conectar</strong><p>El contrato de integración se definirá en backend/api.</p></div></div>
      </aside>
    </div>
  );
}

function StatCard({ label, value, detail, tone }: { label: string; value: string; detail: string; tone?: "warning" }) {
  return <article className="module-stat-card"><span>{label}</span><strong className={tone === "warning" ? "text-warning" : ""}>{value}</strong><small>{detail}</small></article>;
}

function PanelTitle({ title, description, action }: { title: string; description: string; action?: string }) {
  return <div className="panel-heading"><div><h3>{title}</h3><p>{description}</p></div>{action && <button className="filter-button">{action}<span>⌄</span></button>}</div>;
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><Boxes size={23} /><strong>{title}</strong><span>{text}</span></div>;
}
