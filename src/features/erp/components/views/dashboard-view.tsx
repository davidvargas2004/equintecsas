import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CircleAlert,
  Clock3,
  DollarSign,
  PackageOpen,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { stages } from "../../data/demo-data";
import { formatCOP, getProgress } from "../../lib/format";
import type { Activity, Material, ModuleId, Project } from "../../types";

type Props = {
  projects: Project[];
  materials: Material[];
  activities: Activity[];
  onNavigate: (module: ModuleId) => void;
};

export function DashboardView({ projects, materials, activities, onNavigate }: Props) {
  const lowStock = materials.filter((material) => material.stock <= material.minStock);
  const activeBudget = projects.reduce((total, project) => total + project.budget, 0);
  const spendToDate = projects.reduce((total, project) => total + project.laborCost, 0);
  const urgentProjects = projects.filter((project) => project.daysToDelivery < 12);

  return (
    <div className="dashboard-stack">
      <section className="factory-hero" aria-label="Ingeniería industrial en movimiento">
        <div className="factory-hero-copy">
          <p className="factory-kicker"><span /> INGENIERÍA QUE SE MUEVE</p>
          <h2>Ideas que se vuelven <em>máquinas.</em></h2>
          <p className="factory-description">Proyectos, fabricación e inventario conectados para llevar cada solución industrial del plano a la planta.</p>
          <div className="factory-specialties">
            <span><Image src="https://api.iconify.design/mdi/robot-industrial.svg?color=%23c3e77b" alt="" width={15} height={15} unoptimized /> Automatización</span>
            <span><Image src="https://api.iconify.design/mdi/cog-sync.svg?color=%23c3e77b" alt="" width={15} height={15} unoptimized /> Diseño mecánico</span>
            <span><Image src="https://api.iconify.design/mdi/tools.svg?color=%23c3e77b" alt="" width={15} height={15} unoptimized /> Fabricación</span>
          </div>
          <button className="factory-hero-link" onClick={() => onNavigate("projects")}>
            Ver proyectos <ArrowRight size={14} />
          </button>
        </div>
        <div className="factory-hero-art">
          <div className="factory-gif-frame">
            <Image
              src="https://media4.giphy.com/media/K7KqBtRvLC7du/200.gif"
              alt="Animación de un taller industrial en movimiento"
              fill
              sizes="(max-width: 680px) 100vw, 40vw"
              unoptimized
            />
            <div className="factory-gif-shade" />
            <span className="factory-gif-label"><i /> MOVIMIENTO EN PLANTA</span>
            <a
              className="factory-gif-credit"
              href="https://giphy.com/gifs/ge-photography-technology-moving-K7KqBtRvLC7du"
              target="_blank"
              rel="noreferrer"
              aria-label="Ver GIF original en GIPHY"
            >
              GIF: GIPHY ↗
            </a>
          </div>
          <div className="factory-engineering-stamp">
            <Image src="https://api.iconify.design/mdi/robot-industrial.svg?color=%23b6d968" alt="" width={23} height={23} unoptimized />
            <span>DISEÑO <b>·</b> INGENIERÍA <b>·</b> ACCIÓN</span>
          </div>
        </div>
      </section>

      <section className="metric-grid" aria-label="Indicadores clave">
        <MetricCard
          label="Proyectos activos"
          value={String(projects.length).padStart(2, "0")}
          note="En fabricación"
          delta="+2 este mes"
          direction="up"
          icon={<BriefcaseBusiness size={18} />}
          color="lime"
        />
        <MetricCard
          label="Presupuesto total"
          value={formatCOP(activeBudget)}
          note="Presupuesto asignado"
          delta="En seguimiento"
          direction="up"
          icon={<DollarSign size={18} />}
          color="blue"
        />
        <MetricCard
          label="Costo ejecutado"
          value={formatCOP(spendToDate)}
          note={`${getProgress(spendToDate, activeBudget)}% del presupuesto`}
          delta="Saludable"
          direction="up"
          icon={<ChartIcon />}
          color="purple"
        />
        <MetricCard
          label="Alertas de stock"
          value={String(lowStock.length).padStart(2, "0")}
          note="Insumos bajo mínimo"
          delta={lowStock.length ? "Requiere atención" : "Todo en orden"}
          direction={lowStock.length ? "down" : "up"}
          icon={<PackageOpen size={18} />}
          color={lowStock.length ? "orange" : "lime"}
        />
      </section>

      <section className="dashboard-columns">
        <div className="panel projects-panel">
          <div className="panel-heading">
            <div><h3>Proyectos en curso</h3><p>Seguimiento de fabricación y entregas</p></div>
            <button className="text-button" onClick={() => onNavigate("projects")}>Ver todos <ArrowRight size={14} /></button>
          </div>
          <div className="project-list">
            {projects.slice(0, 3).map((project) => {
              const progress = Math.round(((project.stageIndex + 1) / stages.length) * 100);
              const advancePct = Math.round((project.advancePaid / project.contractValue) * 100);
              return (
                <article className="project-row" key={project.id}>
                  <div className={`project-symbol symbol-${project.stageIndex % 3}`}>
                    <BriefcaseBusiness size={18} />
                  </div>
                  <div className="project-main">
                    <div className="project-title-line">
                      <div><strong>{project.name}</strong><span>{project.client} <i>·</i> {project.id}</span></div>
                      <span className={`delivery-pill ${project.daysToDelivery < 12 ? "delivery-soon" : ""}`}>
                        <Clock3 size={12} /> {project.daysToDelivery} días
                      </span>
                    </div>
                    <div className="project-progress-meta">
                      <span>{stages[project.stageIndex]}</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
                    <div className="project-advance"><span>Adelanto del cliente</span><span>{advancePct}% <i>/ meta {project.expectedAdvancePct}%</i></span></div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="panel alerts-panel">
          <div className="panel-heading">
            <div><h3>Atención requerida</h3><p>Temas para revisar hoy</p></div>
            <span className="alert-count">{urgentProjects.length + lowStock.length}</span>
          </div>
          <div className="alert-list">
            {urgentProjects.slice(0, 2).map((project) => (
              <button className="alert-row" key={project.id} onClick={() => onNavigate("projects")}>
                <span className="alert-icon alert-amber"><Clock3 size={16} /></span>
                <span className="alert-copy"><strong>Entrega próxima</strong><span>{project.client} · {project.daysToDelivery} días</span></span>
                <ArrowRight size={15} />
              </button>
            ))}
            {lowStock.slice(0, 2).map((material) => (
              <button className="alert-row" key={material.id} onClick={() => onNavigate("inventory")}>
                <span className="alert-icon alert-red"><CircleAlert size={16} /></span>
                <span className="alert-copy"><strong>Stock bajo · {material.name}</strong><span>{material.stock} {material.unit} disponibles</span></span>
                <ArrowRight size={15} />
              </button>
            ))}
            {!urgentProjects.length && !lowStock.length && <p className="empty-note">No hay alertas pendientes.</p>}
          </div>
          <button className="alerts-footer" onClick={() => onNavigate("accounting")}>Ver centro de alertas <ArrowRight size={14} /></button>
        </div>
      </section>

      <section className="dashboard-columns lower-columns">
        <div className="panel activity-panel">
          <div className="panel-heading">
            <div><h3>Actividad reciente</h3><p>Últimos movimientos del equipo</p></div>
            <button className="icon-button subtle-icon" aria-label="Más opciones">···</button>
          </div>
          <div className="activity-list">
            {activities.map((activity, index) => (
              <div className="activity-row" key={`${activity.actor}-${index}`}>
                <div className={`activity-avatar activity-${index}`}>{index === 1 ? <Sparkles size={15} /> : activity.actor.slice(0, 1)}</div>
                <div className="activity-copy"><div><strong>{activity.actor}</strong><span className="activity-tag">{activity.tag}</span></div><p>{activity.text}</p><time>{activity.time}</time></div>
              </div>
            ))}
          </div>
          <button className="activity-link" onClick={() => onNavigate("projects")}>Ver registro de actividad <ArrowRight size={14} /></button>
        </div>
        <div className="panel snapshot-panel">
          <div className="panel-heading">
            <div><h3>Resumen financiero</h3><p>Presupuesto vs. ejecución</p></div>
            <span className="period-chip">Este mes <ChevronIcon /></span>
          </div>
          <div className="finance-total"><strong>{formatCOP(activeBudget)}</strong><span>Presupuesto total</span></div>
          <div className="finance-chart" aria-label="Gráfico de presupuesto y ejecución">
            {[42, 63, 54, 76, 62, 88, 68, 78, 60, 92, 73, 82].map((height, index) => (
              <div className="chart-column" key={index}>
                <span className="chart-bar-muted" style={{ height: `${height}%` }} />
                <span className="chart-bar-bright" style={{ height: `${Math.max(height - 25, 16)}%` }} />
              </div>
            ))}
          </div>
          <div className="chart-legend"><span><i className="legend-budget" /> Presupuestado</span><span><i className="legend-spent" /> Ejecutado</span></div>
          <div className="finance-foot"><span>Ejecutado al corte</span><strong>{formatCOP(spendToDate)}</strong></div>
        </div>
      </section>

      <button className="assistant-fab" onClick={() => onNavigate("assistant")} aria-label="Abrir asistente de planta">
        <Sparkles size={19} /><span>Asistente de planta</span><span className="fab-status" />
      </button>
    </div>
  );
}

function MetricCard({
  label, value, note, delta, direction, icon, color,
}: {
  label: string;
  value: string;
  note: string;
  delta: string;
  direction: "up" | "down";
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-topline"><span>{label}</span><span className={`metric-icon metric-${color}`}>{icon}</span></div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-bottom"><span>{note}</span><span className={`metric-delta ${direction}`} >{direction === "up" ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{delta}</span></div>
    </article>
  );
}

function ChartIcon() {
  return <span className="chart-icon-glyph">↗</span>;
}

function ChevronIcon() {
  return <span className="chevron-down-small">⌄</span>;
}
