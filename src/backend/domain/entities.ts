export type ProjectStatus = "planned" | "in_progress" | "completed" | "cancelled";

export type ProjectRecord = {
  id: string;
  name: string;
  clientId: string;
  clientName: string;
  stageIndex: number;
  stageName: string;
  deliveryDate: string | null;
  status: ProjectStatus;
  contractValue: number;
  advancePaid: number;
  expectedAdvancePct: number;
  budget: number;
  laborCost: number;
  assemblyCode: string;
};

export type InventoryItemType = "material" | "tool";

export type InventoryItemRecord = {
  id: string;
  code: string;
  name: string;
  itemType: InventoryItemType;
  unit: string;
  stock: number;
  minStock: number;
  unitCost: number;
  active: boolean;
};

export type ActivityRecord = {
  id: string;
  projectId: string | null;
  projectName: string | null;
  actor: string;
  tag: string;
  description: string;
  createdAt: string;
};
