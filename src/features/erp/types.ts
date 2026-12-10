export type ModuleId =
  | "dashboard"
  | "projects"
  | "stages"
  | "inventory"
  | "assembly"
  | "accounting"
  | "assistant";

export type UserRole = "admin" | "accounting" | `stage_${number}`;

export type Project = {
  id: string;
  name: string;
  client: string;
  status?: "planned" | "in_progress" | "completed" | "cancelled";
  stageIndex: number;
  daysToDelivery: number | null;
  contractValue: number;
  advancePaid: number;
  expectedAdvancePct: number;
  budget: number;
  laborCost: number;
  assemblyCode: string;
};

export type Material = {
  id: string;
  code: string;
  name: string;
  itemType: "material" | "tool";
  unit: string;
  stock: number;
  minStock: number;
  unitCost: number;
};

export type Activity = {
  time: string;
  actor: string;
  tag: string;
  text: string;
};
