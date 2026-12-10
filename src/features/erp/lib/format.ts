export function formatCOP(value: number) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function getProgress(current: number, total: number) {
  return total > 0 ? Math.min(Math.round((current / total) * 100), 100) : 0;
}
