import { NextResponse } from "next/server";

export const runtime = "nodejs";

export function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Equintec ERP API",
      version: "0.1.0",
      description: "API operativa interna sobre PostgreSQL",
    },
    servers: [{ url: "/api" }],
    paths: {
      "/health": { get: { operationId: "health", responses: { "200": { description: "Proceso activo" } } } },
      "/ready": { get: { operationId: "ready", responses: { "200": { description: "Dependencias disponibles" }, "500": { description: "Dependencia no disponible" } } } },
      "/auth/login": { post: { operationId: "login", responses: { "200": { description: "Sesión iniciada" }, "401": { description: "Credenciales inválidas" } } } },
      "/auth/refresh": { post: { operationId: "refreshSession", responses: { "200": { description: "Sesión renovada" }, "401": { description: "Refresh token inválido" } } } },
      "/auth/logout": { post: { operationId: "logout", responses: { "200": { description: "Sesión revocada" } } } },
      "/auth/me": { get: { operationId: "currentUser", responses: { "200": { description: "Usuario autenticado" }, "401": { description: "No autenticado" } } } },
      "/auth/change-password": { post: { operationId: "changePassword", responses: { "200": { description: "Contraseña modificada" }, "401": { description: "Sesión o contraseña inválida" } } } },
      "/projects": { get: { operationId: "listProjects", responses: { "200": { description: "Listado de proyectos" } } } },
      "/projects/{id}/change-stage": { post: { operationId: "changeProjectStage", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Etapa actualizada" }, "404": { description: "Proyecto no encontrado" } } } },
      "/clients": { get: { operationId: "listClients", responses: { "200": { description: "Listado de clientes" } } }, post: { operationId: "createClient", responses: { "200": { description: "Cliente creado" }, "403": { description: "Permiso insuficiente" } } } },
      "/inventory": { get: { operationId: "listInventory", responses: { "200": { description: "Inventario activo" } } } },
      "/inventory/movements": { post: { operationId: "createInventoryMovement", responses: { "200": { description: "Movimiento registrado" }, "409": { description: "Regla de stock incumplida" } } } },
      "/activities": { get: { operationId: "listActivities", responses: { "200": { description: "Actividades recientes" } } } },
    },
  });
}
