"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Boxes,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  Command,
  LayoutDashboard,
  Menu,
  Search,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { activities, materials, navGroups, projects, stages } from "../data/demo-data";
import type { ModuleId, UserRole } from "../types";
import { DashboardView } from "./views/dashboard-view";
import { ModuleView } from "./views/module-view";

const iconByName = {
  layout: LayoutDashboard,
  briefcase: BriefcaseBusiness,
  workflow: Workflow,
  boxes: Boxes,
  clipboard: ClipboardList,
  chart: ChartNoAxesCombined,
  sparkles: Sparkles,
};

const moduleLabels: Record<ModuleId, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Panel ejecutivo",
    subtitle: "Resumen de operación, producción y finanzas.",
  },
  projects: {
    title: "Proyectos",
    subtitle: "Seguimiento de fabricación, entregas y clientes.",
  },
  stages: {
    title: "Portal de etapas",
    subtitle: "Avance y trazabilidad de los procesos de planta.",
  },
  inventory: {
    title: "Inventarios",
    subtitle: "Control de materias primas, herramientas y existencias.",
  },
  assembly: {
    title: "Notas de ensamble",
    subtitle: "Consolidado de costos y consumos por proyecto.",
  },
  accounting: {
    title: "Contabilidad",
    subtitle: "Presupuestos, adelantos y compromisos financieros.",
  },
  assistant: {
    title: "Asistente de planta",
    subtitle: "Interfaz de captura operativa preparada para integración.",
  },
};

const roleOptions: { value: UserRole; label: string }[] = [
  { value: "admin", label: "Gerencia general" },
  { value: "accounting", label: "Área contable" },
  ...stages.map((stage, index) => ({
    value: `stage_${index}` as UserRole,
    label: `Etapa ${index + 1} · ${stage}`,
  })),
];

export function ErpApp() {
  const [activeModule, setActiveModule] = useState<ModuleId>("dashboard");
  const [role, setRole] = useState<UserRole>("admin");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");

  const availableGroups = useMemo(() => {
    if (role.startsWith("stage_")) {
      return [{ label: "Mi espacio", items: navGroups[0].items.filter((item) => item.id === "stages") }];
    }
    if (role === "accounting") {
      return [
        {
          label: "Finanzas",
          items: navGroups[1].items.filter((item) => item.id === "accounting" || item.id === "assembly"),
        },
      ];
    }
    return navGroups;
  }, [role]);

  const filteredProjects = projects.filter((project) =>
    `${project.name} ${project.client} ${project.id}`.toLowerCase().includes(query.toLowerCase()),
  );
  const page = moduleLabels[activeModule];

  function navigate(module: ModuleId) {
    const permitted =
      role.startsWith("stage_")
        ? module === "stages"
        : role === "accounting"
          ? module === "accounting" || module === "assembly"
          : true;
    if (!permitted) return;
    setActiveModule(module);
    setSidebarOpen(false);
    setQuery("");
  }

  function handleRoleChange(value: UserRole) {
    setRole(value);
    setActiveModule(value.startsWith("stage_") ? "stages" : value === "accounting" ? "accounting" : "dashboard");
    setSidebarOpen(false);
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-overlay" aria-label="Cerrar menú" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div>
          <div className="brand-row">
            <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigate("dashboard"); }}>
              <span className="brand-mark">e</span>
              <span className="brand-name">quintec<span className="brand-reg">®</span></span>
            </a>
            <button className="icon-button sidebar-close" aria-label="Cerrar menú" onClick={() => setSidebarOpen(false)}>
              <X size={18} />
            </button>
          </div>
          <div className="brand-caption"><span /> INGENIERÍA PERSONALIZADA</div>

          <div className="workspace-switcher">
            <div className="workspace-avatar">EQ</div>
            <div className="workspace-copy">
              <strong>Equintec S.A.S.</strong>
              <span>Workspace principal</span>
            </div>
            <ChevronDown size={15} />
          </div>

          <nav className="sidebar-nav" aria-label="Navegación principal">
            {availableGroups.map((group) => (
              <div className="nav-group" key={group.label}>
                <p className="nav-label">{group.label}</p>
                {group.items.map((item) => {
                  const Icon = iconByName[item.icon];
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      className={`nav-item ${isActive ? "nav-item-active" : ""}`}
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <Icon size={18} strokeWidth={1.8} />
                      <span>{item.label}</span>
                      {"badge" in item && <span className="nav-badge">{item.badge}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="ai-promo">
            <div className="ai-promo-icon"><Sparkles size={16} /></div>
            <strong>Operación inteligente</strong>
            <p>Centraliza el trabajo de planta en un solo lugar.</p>
            <button onClick={() => navigate("assistant")}>Explorar asistente <span>→</span></button>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">DV</div>
            <div className="profile-copy"><strong>David Vargas</strong><span>Administrador</span></div>
            <button className="icon-button profile-menu" aria-label="Opciones de perfil"><ChevronDown size={16} /></button>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Abrir menú" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
            <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{page.title}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={16} />
              <input
                aria-label="Buscar proyectos"
                placeholder="Buscar proyecto, cliente..."
                value={query}
                onChange={(event) => { setQuery(event.target.value); setActiveModule("projects"); }}
              />
              <kbd><Command size={11} /> K</kbd>
            </label>
            <button className="icon-button notification-button" aria-label="Notificaciones">
              <Bell size={18} />
              <span />
            </button>
            <div className="topbar-divider" />
            <label className="role-picker">
              <span>Vista</span>
              <select value={role} onChange={(event) => handleRoleChange(event.target.value as UserRole)} aria-label="Seleccionar rol">
                {roleOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
              </select>
            </label>
          </div>
        </header>

        <main className="content-area">
          <div className="page-heading">
            <div>
              <p className="eyebrow">{activeModule === "dashboard" ? "MIÉRCOLES, 10 DE DICIEMBRE · 2026" : "EQUINTEC · OPERACIONES"}</p>
              <h1>{page.title}</h1>
              <p className="page-subtitle">{page.subtitle}</p>
            </div>
            {activeModule !== "assistant" && (
              <button className="button button-primary" onClick={() => navigate(activeModule === "dashboard" ? "projects" : activeModule)}>
                <span className="button-plus">＋</span>
                {activeModule === "dashboard" ? "Nuevo proyecto" : "Nueva actividad"}
              </button>
            )}
          </div>

          {activeModule === "dashboard" ? (
            <DashboardView
              projects={filteredProjects}
              materials={materials}
              activities={activities}
              onNavigate={navigate}
            />
          ) : (
            <ModuleView
              module={activeModule}
              projects={filteredProjects}
              materials={materials}
              onNavigate={navigate}
              stageIndex={role.startsWith("stage_") ? Number(role.split("_")[1]) : undefined}
            />
          )}
          <footer className="page-footer">
            <span>© 2026 Equintec S.A.S. · Bogotá, Colombia</span>
            <span><span className="status-dot" /> Todos los sistemas operativos</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
