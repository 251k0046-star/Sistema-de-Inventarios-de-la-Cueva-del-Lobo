import type { Timestamp } from 'firebase/firestore';

export const PRODUCT_CATEGORIES = [
  'Abarrotes',
  'Bebidas',
  'Lácteos',
  'Botanas',
  'Higiene',
  'Panadería',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export type MovementType = 'entrada' | 'salida' | 'ajuste';

export type AbcClass = 'A' | 'B' | 'C';

export type StockStatus = 'optimo' | 'reordenar' | 'critico' | 'agotado';

export interface StoreConfig {
  id: string;
  name: string;
  ownerId: string;
  defaultOrderCost: number;
  defaultServiceLevelZ: number;
  workingDaysPerYear: number;
  currencySymbol: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  supplier: string;
  unitCost: number;
  salePrice: number;
  currentStock: number;
  annualDemand: number;
  orderCost: number;
  holdingCost: number;
  leadTimeDays: number;
  demandStdDevDaily: number;
  serviceLevelZ: number;
  shortageCost?: number;
  ownerId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductInput {
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  supplier: string;
  unitCost: number;
  salePrice: number;
  currentStock: number;
  annualDemand: number;
  orderCost: number;
  holdingCost: number;
  leadTimeDays: number;
  demandStdDevDaily: number;
  serviceLevelZ: number;
  shortageCost: number;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  type: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCostAtTime: number;
  reason: string;
  ownerId: string;
  createdAt?: Timestamp;
}

export interface OperationsResearchMetrics {
  dailyDemand: number;
  eoqExact: number;
  eoqUnits: number;
  eoqWithShortageExact: number;
  eoqWithShortageUnits: number;
  maxShortageUnits: number;
  totalCostWithShortage: number;
  safetyStock: number;
  reorderPoint: number;
  ordersPerYear: number;
  cycleDays: number;
  annualOrderingCost: number;
  annualHoldingCost: number;
  totalManagementCost: number;
  totalAcquisitionAndManagementCost: number;
  stockValue: number;
  annualConsumptionValue: number;
  coverageDays: number;
  turnoverRate: number;
  grossMarginPct: number;
  status: StockStatus;
}

export interface EnrichedProduct extends Product {
  or: OperationsResearchMetrics;
  abcClass: AbcClass;
  valueSharePct: number;
  cumulativeValuePct: number;
}

export interface AbcSummaryRow {
  abcClass: AbcClass;
  itemCount: number;
  itemPct: number;
  annualValue: number;
  valuePct: number;
  policy: string;
}
