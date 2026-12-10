"use client";

import { useEffect, useMemo, useState } from "react";
import {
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
import { navGroups, stages } from "../data/demo-data";
import { ApiActivity, ApiClient, ApiInventoryItem, ApiProject, AuthSession, apiRequest } from "../lib/api-client";
import { InventoryMovementDialog, InventoryMovementInput } from "./inventory-movement-dialog";
import { LoginDialog } from "./login-dialog";
import { NewProjectInput, ProjectDialog } from "./project-dialog";
import type { Activity, Material, ModuleId, Project, UserRole } from "../types";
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

type ConnectionStatus = "connecting" | "connected" | "degraded";

function mapProject(project: ApiProject): Project {
  const deliveryDate = project.deliveryDate ? new Date(`${project.deliveryDate}T00:00:00`) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysToDelivery = deliveryDate
    ? Math.max(0, Math.ceil((deliveryDate.getTime() - today.getTime()) / 86_400_000))
    : null;
  return {
    id: project.id,
    name: project.name,
    client: project.clientName,
    status: project.status,
    stageIndex: project.stageIndex,
    daysToDelivery,
    contractValue: project.contractValue,
    advancePaid: project.advancePaid,
    expectedAdvancePct: project.expectedAdvancePct,
    budget: project.budget,
    laborCost: project.laborCost,
    assemblyCode: project.assemblyCode,
  };
}

function mapInventoryItem(item: ApiInventoryItem): Material {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    itemType: item.itemType,
    unit: item.unit,
    stock: item.stock,
    minStock: item.minStock,
    unitCost: item.unitCost,
  };
}

function mapActivity(activity: ApiActivity): Activity {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - new Date(activity.createdAt).getTime()) / 60_000));
  const time =
    elapsedMinutes < 1
      ? "Ahora"
      : elapsedMinutes < 60
        ? `Hace ${elapsedMinutes} min`
        : elapsedMinutes < 1_440
          ? `Hace ${Math.floor(elapsedMinutes / 60)} h`
          : `Hace ${Math.floor(elapsedMinutes / 1_440)} días`;
  return { actor: activity.actor, tag: activity.tag, text: activity.description, time };
}

export function ErpApp() {
  const [activeModule, setActiveModule] = useState<ModuleId>("dashboard");
  const [role, setRole] = useState<UserRole>("admin");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [connectionError, setConnectionError] = useState("");
  const [actionError, setActionError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [createAfterLogin, setCreateAfterLogin] = useState(false);
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [inventoryAfterLogin, setInventoryAfterLogin] = useState(false);
  const [pendingStageProject, setPendingStageProject] = useState<Project | null>(null);

  useEffect(() => {
    let active = true;
    setConnectionStatus("connecting");

    async function loadBackendData() {
      const results = await Promise.allSettled([
        apiRequest<{ status: string }>("/api/health"),
        apiRequest<ApiProject[]>("/api/projects"),
        apiRequest<ApiInventoryItem[]>("/api/inventory"),
        apiRequest<ApiActivity[]>("/api/activities"),
        apiRequest<ApiClient[]>("/api/clients"),
      ] as const);

      if (!active) return;

      const [, projectsResult, inventoryResult, activitiesResult, clientsResult] = results;
      if (projectsResult.status === "fulfilled") setProjects(projectsResult.value.map(mapProject));
      if (inventoryResult.status === "fulfilled") setMaterials(inventoryResult.value.map(mapInventoryItem));
      if (activitiesResult.status === "fulfilled") setActivities(activitiesResult.value.map(mapActivity));
      if (clientsResult.status === "fulfilled") setClients(clientsResult.value);

      const failures = results.flatMap((result, index) =>
        result.status === "rejected"
          ? [`${["salud del backend", "proyectos", "inventario", "actividad", "clientes"][index]}: ${result.reason instanceof Error ? result.reason.message : "Error de conexión"}`]
          : [],
      );
      setConnectionStatus(failures.length ? "degraded" : "connected");
      setConnectionError(failures.join(" · "));
    }

    void loadBackendData();
    return () => {
      active = false;
    };
  }, [refreshKey]);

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

  function openProjectCreation() {
    if (!session) {
      setCreateAfterLogin(true);
      setLoginOpen(true);
      return;
    }
    setProjectDialogOpen(true);
  }

  function handleLogin(authSession: AuthSession) {
    setSession(authSession);
    setLoginOpen(false);
    if (createAfterLogin) {
      setProjectDialogOpen(true);
      setCreateAfterLogin(false);
    }
    if (inventoryAfterLogin) {
      setInventoryDialogOpen(true);
      setInventoryAfterLogin(false);
    }
    if (pendingStageProject) {
      void changeProjectStage(pendingStageProject, authSession.accessToken).catch((error: unknown) =>
        setActionError(error instanceof Error ? error.message : "No se pudo actualizar la etapa."),
      );
      setPendingStageProject(null);
    }
  }

  async function handleLogout() {
    if (session) {
      await apiRequest<{ loggedOut: boolean }>("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
    }
    setSession(null);
    setActionError("");
  }

  async function createProject(input: NewProjectInput) {
    if (!session) throw new Error("Inicia sesión antes de crear un proyecto.");
    await apiRequest<ApiProject>("/api/projects", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.accessToken}` },
      body: JSON.stringify({ ...input, stageIndex: 0 }),
    });
    setProjectDialogOpen(false);
    setActionError("");
    setRefreshKey((current) => current + 1);
  }

  async function createInventoryMovement(input: InventoryMovementInput) {
    if (!session) throw new Error("Inicia sesión antes de registrar un movimiento.");
    await apiRequest("/api/inventory/movements", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.accessToken}` },
      body: JSON.stringify({ ...input, actor: session.user.email }),
    });
    setInventoryDialogOpen(false);
    setActionError("");
    setRefreshKey((current) => current + 1);
  }

  async function changeProjectStage(project: Project, accessToken: string) {
    if (project.stageIndex >= stages.length - 1) return;
    await apiRequest(`/api/projects/${encodeURIComponent(project.id)}/change-stage`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ stageIndex: project.stageIndex + 1, notes: "Etapa completada desde el portal de producción" }),
    });
    setActionError("");
    setRefreshKey((current) => current + 1);
  }

  function registerInventoryMovement() {
    if (!session) {
      setInventoryAfterLogin(true);
      setLoginOpen(true);
      return;
    }
    setInventoryDialogOpen(true);
  }

  function advanceProject(project: Project) {
    if (!session) {
      setPendingStageProject(project);
      setLoginOpen(true);
      return;
    }
    void changeProjectStage(project, session.accessToken).catch((error: unknown) =>
      setActionError(error instanceof Error ? error.message : "No se pudo actualizar la etapa."),
    );
  }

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
            <div className="profile-avatar">{session ? session.user.name.slice(0, 2).toUpperCase() : "EQ"}</div>
            <div className="profile-copy"><strong>{session?.user.name ?? "Equintec"}</strong><span>{session?.user.email ?? "Sesión no iniciada"}</span></div>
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
            <div className="topbar-divider" />
            <button
              className="button button-secondary auth-button"
              onClick={() => session ? void handleLogout().catch((error: unknown) => setActionError(error instanceof Error ? error.message : "No se pudo cerrar sesión.")) : setLoginOpen(true)}
            >
              {session ? "Cerrar sesión" : "Iniciar sesión"}
            </button>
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
              (activeModule === "dashboard" || activeModule === "projects") && <button className="button button-primary" onClick={() => {
                if (activeModule === "dashboard") navigate("projects");
                openProjectCreation();
              }}>
                <span className="button-plus">＋</span>
                Nuevo proyecto
              </button>
            )}
          </div>

          <div className={`backend-banner backend-${connectionStatus}`} role="status">
            <span className="status-dot" />
            <span>
              {connectionStatus === "connected"
                ? "Backend y PostgreSQL conectados; proyectos, inventario y actividad cargados desde la API."
                : connectionStatus === "connecting"
                  ? "Conectando con el backend y PostgreSQL..."
                  : "Conexión parcial: revisa la API y la configuración de PostgreSQL."}
            </span>
            {connectionError && <small>{connectionError}</small>}
            {connectionStatus === "degraded" && <button type="button" onClick={() => setRefreshKey((current) => current + 1)}>Reintentar</button>}
          </div>
          {actionError && <p className="action-error" role="alert">{actionError}</p>}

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
              stageIndex={role.startsWith("stage_") ? Number(role.split("_")[1]) : undefined}
              onAdvanceProject={advanceProject}
              onRegisterInventoryMovement={registerInventoryMovement}
            />
          )}
          <footer className="page-footer">
            <span>© 2026 Equintec S.A.S. · Bogotá, Colombia</span>
            <span className={`connection-label backend-${connectionStatus}`}><span className="status-dot" />{connectionStatus === "connected" ? "Backend conectado" : connectionStatus === "connecting" ? "Conectando..." : "Backend sin conexión"}</span>
          </footer>
        </main>
      </div>
      {loginOpen && <LoginDialog onClose={() => { setLoginOpen(false); setCreateAfterLogin(false); setInventoryAfterLogin(false); setPendingStageProject(null); }} onLogin={handleLogin} />}
      {projectDialogOpen && <ProjectDialog clients={clients} onClose={() => setProjectDialogOpen(false)} onCreate={createProject} />}
      {inventoryDialogOpen && <InventoryMovementDialog inventory={materials} projects={projects} onClose={() => setInventoryDialogOpen(false)} onCreate={createInventoryMovement} />}
    </div>
  );
}
