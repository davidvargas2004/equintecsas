import type { Activity, Material, Project } from "../types";

export const stages = [
  "Diseño e Ingeniería",
  "Corte y Doblez",
  "Soldadura y Estructura",
  "Pintura y Acabados",
  "Montaje Industrial",
  "Pruebas y Entrega",
];

export const projects: Project[] = [
  {
    id: "PRJ-2026-01",
    name: "Cabina de Pintura Aeronáutica",
    client: "Avianca",
    stageIndex: 2,
    daysToDelivery: 8,
    contractValue: 95_000_000,
    advancePaid: 38_000_000,
    expectedAdvancePct: 70,
    budget: 68_000_000,
    laborCost: 16_500_000,
    assemblyCode: "NE-2026-001",
  },
  {
    id: "PRJ-2026-02",
    name: "Horno Industrial de Secado",
    client: "C.I. Maxiflores",
    stageIndex: 3,
    daysToDelivery: 5,
    contractValue: 64_000_000,
    advancePaid: 32_000_000,
    expectedAdvancePct: 75,
    budget: 45_000_000,
    laborCost: 12_200_000,
    assemblyCode: "NE-2026-002",
  },
  {
    id: "PRJ-2026-03",
    name: "Cabina de Sandblasting Industrial",
    client: "Satena",
    stageIndex: 0,
    daysToDelivery: 22,
    contractValue: 78_000_000,
    advancePaid: 62_400_000,
    expectedAdvancePct: 70,
    budget: 54_000_000,
    laborCost: 6_800_000,
    assemblyCode: "NE-2026-003",
  },
];

export const materials: Material[] = [
  {
    id: "MP-01",
    code: "LAM-CR16",
    name: "Lámina CR Calibre 16",
    itemType: "material",
    unit: "Und",
    stock: 28,
    minStock: 15,
    unitCost: 345_000,
  },
  {
    id: "MP-02",
    code: "PIN-POL",
    name: "Pintura Electrostática Polvo",
    itemType: "material",
    unit: "Gal",
    stock: 12,
    minStock: 15,
    unitCost: 185_000,
  },
  {
    id: "MP-03",
    code: "MOT-5HP",
    name: "Motor Extractor 5HP",
    itemType: "material",
    unit: "Und",
    stock: 3,
    minStock: 4,
    unitCost: 2_850_000,
  },
  {
    id: "MP-04",
    code: "PER-IPE",
    name: "Perfil Estructural IPE",
    itemType: "material",
    unit: "Tramo 6m",
    stock: 34,
    minStock: 20,
    unitCost: 165_000,
  },
  {
    id: "MP-05",
    code: "TOR-INOX",
    name: "Tornillería Inox (Kit x100)",
    itemType: "material",
    unit: "Kit",
    stock: 45,
    minStock: 20,
    unitCost: 48_000,
  },
];

export const activities: Activity[] = [
  {
    time: "Hace 15 min",
    actor: "Téc. Jhonatan Rojas",
    tag: "ETAPA",
    text: "Subió evidencia de espesor de pintura en Horno C.I. Maxiflores.",
  },
  {
    time: "Hace 42 min",
    actor: "Asistente IA WhatsApp",
    tag: "IA",
    text: "Descontó 4 motores extractores 5HP para Cabina Avianca.",
  },
  {
    time: "Hace 2 horas",
    actor: "Téc. Carlos Méndez",
    tag: "HERRAMIENTA",
    text: "Retiró Equipo Soldadura MIG 250A para PRJ-2026-01.",
  },
];

export const navGroups = [
  {
    label: "Operación",
    items: [
      { id: "dashboard", label: "Panel ejecutivo", icon: "layout" },
      { id: "projects", label: "Proyectos", icon: "briefcase" },
      { id: "stages", label: "Portal de etapas", icon: "workflow" },
    ],
  },
  {
    label: "Recursos",
    items: [
      { id: "inventory", label: "Inventarios", icon: "boxes", badge: "2" },
      { id: "assembly", label: "Notas de ensamble", icon: "clipboard" },
      { id: "accounting", label: "Contabilidad", icon: "chart" },
    ],
  },
  {
    label: "Inteligencia",
    items: [{ id: "assistant", label: "Asistente de planta", icon: "sparkles" }],
  },
] as const;
