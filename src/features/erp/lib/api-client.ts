export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");

  const response = await fetch(path, {
    ...init,
    headers,
    cache: "no-store",
  });
  const payload: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `Error HTTP ${response.status}`;
    throw new Error(message);
  }

  return payload as T;
}

export type ApiProject = {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  status: "planned" | "in_progress" | "completed" | "cancelled";
  stageIndex: number;
  deliveryDate: string | null;
  contractValue: number;
  advancePaid: number;
  expectedAdvancePct: number;
  budget: number;
  laborCost: number;
  assemblyCode: string;
};

export type ApiClient = {
  id: string;
  name: string;
};

export type ApiInventoryItem = {
  id: string;
  code: string;
  name: string;
  itemType: "material" | "tool";
  unit: string;
  stock: number;
  minStock: number;
  unitCost: number;
};

export type ApiActivity = {
  actor: string;
  tag: string;
  description: string;
  createdAt: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
};
