export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(amount);
}

export function formatNumber(num: number, maximumFractionDigits: number = 2) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits,
  }).format(num);
}

export const fmtKg = (n: number) => {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 1
  }).format(n) + " kg";
};

export const fmtDate = (s: string | Date) => {
  if (!s) return "";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(s));
};

export const fmtDateWithTime = (s: string | Date) => {
  if (!s) return "";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(s));
};

export function formatWeight(kg: number) {
  return fmtKg(kg);
}

export function formatDate(dateStr: string | Date) {
  return fmtDate(dateStr);
}

export function formatDateTime(dateStr: string | Date) {
  return fmtDateWithTime(dateStr);
}

export const MAGAZINE_STATUS: Record<string, string> = {
  active: "Activo",
  inactive: "Inactivo",
  maintenance: "Mantenimiento"
};

export const TRANSPORT_STATUS: Record<string, string> = {
  scheduled: "Programado",
  in_transit: "En tránsito",
  delivered: "Entregado",
  cancelled: "Cancelado"
};

export const MOVEMENT_TYPE: Record<string, string> = {
  entry: "Entrada",
  exit: "Salida",
  transfer: "Transferencia"
};

export const MATERIAL_TYPE: Record<string, string> = {
  dynamite: "Dinamita",
  emulsion: "Emulsión",
  anfo: "ANFO",
  detonator: "Detonador",
  booster: "Booster",
  fuse: "Cordón detonante",
  other: "Otro"
};
