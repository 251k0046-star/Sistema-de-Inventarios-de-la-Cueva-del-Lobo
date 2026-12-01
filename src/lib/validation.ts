import {
  PRODUCT_CATEGORIES,
  type MovementType,
  type ProductCategory,
  type ProductInput,
} from '../types/inventory';

// Verbatim synchronized with firebase-blueprint.json
export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export const LIMITS = {
  sku: { min: 2, max: 32 },
  name: { min: 2, max: 120 },
  unit: { min: 1, max: 24 },
  supplier: { min: 1, max: 80 },
  reason: { min: 2, max: 200 },
  storeName: { min: 2, max: 80 },
  currencySymbol: { min: 1, max: 6 },
  displayName: { min: 1, max: 100 },
};

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function sanitizeIdString(raw: string, maxLen = 32): string {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_\-]/g, '');
  return cleaned.slice(0, maxLen);
}

export function validateProductInput(raw: ProductInput): {
  valid: boolean;
  errors: string[];
  sanitized: ProductInput;
} {
  const errors: string[] = [];
  const sku = sanitizeIdString(raw.sku, LIMITS.sku.max);
  const name = raw.name.trim().slice(0, LIMITS.name.max);
  const unit = raw.unit.trim().slice(0, LIMITS.unit.max);
  const supplier = raw.supplier.trim().slice(0, LIMITS.supplier.max);
  const category: ProductCategory = PRODUCT_CATEGORIES.includes(raw.category)
    ? raw.category
    : 'Abarrotes';

  if (sku.length < LIMITS.sku.min || !ID_PATTERN.test(sku)) {
    errors.push('El SKU debe tener entre 2 y 32 caracteres alfanuméricos, guiones o guiones bajos.');
  }
  if (name.length < LIMITS.name.min) {
    errors.push('El nombre del producto debe tener al menos 2 caracteres.');
  }
  if (unit.length < LIMITS.unit.min) {
    errors.push('La unidad de medida es obligatoria.');
  }
  if (supplier.length < LIMITS.supplier.min) {
    errors.push('El nombre del proveedor es obligatorio.');
  }
  if (!(raw.unitCost > 0) || raw.unitCost > 1_000_000) {
    errors.push('El costo unitario (C) debe ser mayor a 0.');
  }
  if (raw.salePrice < 0 || raw.salePrice > 1_000_000) {
    errors.push('El precio de venta no puede ser negativo.');
  }
  if (raw.currentStock < 0 || raw.currentStock > 10_000_000) {
    errors.push('El stock actual debe ser mayor o igual a 0.');
  }
  if (raw.annualDemand < 0 || raw.annualDemand > 100_000_000) {
    errors.push('La demanda anual (D) debe ser mayor o igual a 0.');
  }
  if (raw.orderCost < 0 || raw.orderCost > 1_000_000) {
    errors.push('El costo por ordenar (S) debe ser mayor o igual a 0.');
  }
  if (!(raw.holdingCost > 0) || raw.holdingCost > 1_000_000) {
    errors.push('El costo anual de mantener (H) debe ser mayor a 0 para calcular EOQ.');
  }
  if (raw.leadTimeDays < 0 || raw.leadTimeDays > 365) {
    errors.push('El tiempo de entrega (L) debe estar entre 0 y 365 días.');
  }
  if (raw.demandStdDevDaily < 0 || raw.demandStdDevDaily > 100_000) {
    errors.push('La desviación estándar diaria debe ser mayor o igual a 0.');
  }
  if (raw.serviceLevelZ < 0 || raw.serviceLevelZ > 5) {
    errors.push('El factor Z de nivel de servicio debe estar entre 0 y 5.');
  }
  if (raw.shortageCost < 0 || raw.shortageCost > 1_000_000) {
    errors.push('El costo de déficit (B) debe ser mayor o igual a 0.');
  }

  const sanitized: ProductInput = {
    sku,
    name,
    category,
    unit,
    supplier,
    unitCost: Number(clampNumber(raw.unitCost, 0.01, 1_000_000).toFixed(2)),
    salePrice: Number(clampNumber(raw.salePrice, 0, 1_000_000).toFixed(2)),
    currentStock: Number(clampNumber(raw.currentStock, 0, 10_000_000).toFixed(2)),
    annualDemand: Number(clampNumber(raw.annualDemand, 0, 100_000_000).toFixed(2)),
    orderCost: Number(clampNumber(raw.orderCost, 0, 1_000_000).toFixed(2)),
    holdingCost: Number(clampNumber(raw.holdingCost, 0.01, 1_000_000).toFixed(2)),
    leadTimeDays: Number(clampNumber(raw.leadTimeDays, 0, 365).toFixed(2)),
    demandStdDevDaily: Number(clampNumber(raw.demandStdDevDaily, 0, 100_000).toFixed(2)),
    serviceLevelZ: Number(clampNumber(raw.serviceLevelZ, 0, 5).toFixed(2)),
    shortageCost: Number(clampNumber(raw.shortageCost ?? 18, 0, 1_000_000).toFixed(2)),
  };

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateMovementInput(
  type: MovementType,
  quantity: number,
  previousStock: number,
  reason: string
): { valid: boolean; error?: string; newStock: number; cleanReason: string; cleanQty: number } {
  const cleanReason = reason.trim().slice(0, LIMITS.reason.max);
  if (cleanReason.length < LIMITS.reason.min) {
    return {
      valid: false,
      error: 'Describe brevemente el motivo del movimiento (mínimo 2 caracteres).',
      newStock: previousStock,
      cleanReason,
      cleanQty: 0,
    };
  }
  if (!Number.isFinite(quantity) || quantity < 0) {
    return {
      valid: false,
      error: 'La cantidad debe ser un número válido no negativo.',
      newStock: previousStock,
      cleanReason,
      cleanQty: 0,
    };
  }

  if (type === 'entrada') {
    if (quantity <= 0) {
      return {
        valid: false,
        error: 'La cantidad de entrada debe ser mayor a 0.',
        newStock: previousStock,
        cleanReason,
        cleanQty: 0,
      };
    }
    const cleanQty = Number(quantity.toFixed(2));
    const newStock = Number((previousStock + cleanQty).toFixed(2));
    return { valid: true, newStock, cleanReason, cleanQty };
  }

  if (type === 'salida') {
    if (quantity <= 0) {
      return {
        valid: false,
        error: 'La cantidad de salida debe ser mayor a 0.',
        newStock: previousStock,
        cleanReason,
        cleanQty: 0,
      };
    }
    const cleanQty = Number(quantity.toFixed(2));
    if (cleanQty > previousStock) {
      return {
        valid: false,
        error: `Stock insuficiente. Disponible: ${previousStock}.`,
        newStock: previousStock,
        cleanReason,
        cleanQty,
      };
    }
    const newStock = Number((previousStock - cleanQty).toFixed(2));
    return { valid: true, newStock, cleanReason, cleanQty };
  }

  // ajuste: quantity represents target physical count
  const targetStock = Number(clampNumber(quantity, 0, 10_000_000).toFixed(2));
  const delta = Number(Math.abs(targetStock - previousStock).toFixed(2));
  return { valid: true, newStock: targetStock, cleanReason, cleanQty: delta };
}
