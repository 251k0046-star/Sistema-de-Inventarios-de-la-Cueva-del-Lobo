import type {
  AbcClass,
  AbcSummaryRow,
  EnrichedProduct,
  OperationsResearchMetrics,
  Product,
  ProductInput,
  StockStatus,
} from '../types/inventory';

export const SERVICE_LEVEL_OPTIONS = [
  { label: 'Determinístico (Z = 0)', z: 0, pct: 50 },
  { label: '90% (Z = 1.28)', z: 1.28, pct: 90 },
  { label: '95% (Z = 1.65)', z: 1.65, pct: 95 },
  { label: '99% (Z = 2.33)', z: 2.33, pct: 99 },
] as const;

export function calculateProductOR(
  product: Pick<
    Product,
    | 'unitCost'
    | 'salePrice'
    | 'currentStock'
    | 'annualDemand'
    | 'orderCost'
    | 'holdingCost'
    | 'leadTimeDays'
    | 'demandStdDevDaily'
    | 'serviceLevelZ'
    | 'shortageCost'
  >,
  workingDaysPerYear = 365
): OperationsResearchMetrics {
  const days = Math.max(1, workingDaysPerYear);
  const D = Math.max(0, product.annualDemand);
  const S = Math.max(0, product.orderCost);
  const H = Math.max(0.0001, product.holdingCost);
  const B = Math.max(0, product.shortageCost ?? 18);
  const L = Math.max(0, product.leadTimeDays);
  const C = Math.max(0.0001, product.unitCost);
  const I = Math.max(0, product.currentStock);

  const dailyDemand = D / days;
  const eoqExact = D > 0 && S > 0 ? Math.sqrt((2 * D * S) / H) : D > 0 ? 1 : 0;
  const eoqUnits = eoqExact > 0 ? Math.max(1, Math.round(eoqExact)) : 0;

  // EOQ con déficit planeado (equilibrio entre preparación S, conservación H y déficit B)
  const eoqWithShortageExact =
    eoqExact > 0 && B > 0 ? eoqExact * Math.sqrt((H + B) / B) : eoqExact;
  const eoqWithShortageUnits =
    eoqWithShortageExact > 0 ? Math.max(1, Math.round(eoqWithShortageExact)) : 0;
  const maxShortageUnits =
    B > 0 ? eoqWithShortageExact * (H / (H + B)) : 0;

  // Modelo determinístico: ROP = d * L (sin stock de seguridad estocástico)
  const safetyStock = 0;
  const reorderPoint = dailyDemand * L;

  const ordersPerYear = eoqExact > 0 ? D / eoqExact : 0;
  const cycleDays = ordersPerYear > 0 ? days / ordersPerYear : 0;

  const annualOrderingCost = eoqExact > 0 ? (D / eoqExact) * S : 0;
  const annualHoldingCost = (eoqExact / 2) * H;
  const totalManagementCost = annualOrderingCost + annualHoldingCost;
  const totalCostWithShortage =
    B > 0 ? Math.sqrt(2 * D * S * H) * Math.sqrt(B / (H + B)) : totalManagementCost;
  const totalAcquisitionAndManagementCost = totalManagementCost + D * C;

  const stockValue = I * C;
  const annualConsumptionValue = D * C;
  const coverageDays = dailyDemand > 0 ? I / dailyDemand : 999;
  const avgInventory = eoqExact / 2;
  const turnoverRate = avgInventory > 0 ? D / avgInventory : 0;
  const grossMarginPct =
    product.salePrice > 0 ? ((product.salePrice - C) / product.salePrice) * 100 : 0;

  let status: StockStatus = 'optimo';
  if (I <= 0) {
    status = 'agotado';
  } else if (I <= reorderPoint) {
    status = 'reordenar';
  }

  return {
    dailyDemand,
    eoqExact,
    eoqUnits,
    eoqWithShortageExact,
    eoqWithShortageUnits,
    maxShortageUnits,
    totalCostWithShortage,
    safetyStock,
    reorderPoint,
    ordersPerYear,
    cycleDays,
    annualOrderingCost,
    annualHoldingCost,
    totalManagementCost,
    totalAcquisitionAndManagementCost,
    stockValue,
    annualConsumptionValue,
    coverageDays,
    turnoverRate,
    grossMarginPct,
    status,
  };
}

export function computeAbcClassification(
  products: Product[],
  workingDaysPerYear = 365
): { enriched: EnrichedProduct[]; summary: AbcSummaryRow[]; totalAnnualValue: number } {
  const withOR = products.map((p) => ({
    ...p,
    or: calculateProductOR(p, workingDaysPerYear),
  }));

  const sorted = [...withOR].sort(
    (a, b) => b.or.annualConsumptionValue - a.or.annualConsumptionValue
  );

  const totalAnnualValue = sorted.reduce((acc, item) => acc + item.or.annualConsumptionValue, 0);

  let runningValue = 0;
  const enriched: EnrichedProduct[] = sorted.map((item, idx) => {
    const valueSharePct =
      totalAnnualValue > 0 ? (item.or.annualConsumptionValue / totalAnnualValue) * 100 : 0;
    runningValue += item.or.annualConsumptionValue;
    const cumulativeValuePct =
      totalAnnualValue > 0 ? (runningValue / totalAnnualValue) * 100 : 0;

    let abcClass: AbcClass = 'C';
    if (idx === 0 || cumulativeValuePct <= 80) {
      abcClass = 'A';
    } else if (cumulativeValuePct <= 95) {
      abcClass = 'B';
    } else {
      abcClass = 'C';
    }

    return {
      ...item,
      abcClass,
      valueSharePct,
      cumulativeValuePct,
    };
  });

  const policies: Record<AbcClass, string> = {
    A: 'Control estricto con revisión continua (Q*, ROP).',
    B: 'Control moderado con revisión quincenal.',
    C: 'Control simplificado con pedidos amplios.',
  };

  const classes: AbcClass[] = ['A', 'B', 'C'];
  const summary: AbcSummaryRow[] = classes.map((cls) => {
    const subset = enriched.filter((p) => p.abcClass === cls);
    const annualValue = subset.reduce((s, p) => s + p.or.annualConsumptionValue, 0);
    return {
      abcClass: cls,
      itemCount: subset.length,
      itemPct: enriched.length > 0 ? (subset.length / enriched.length) * 100 : 0,
      annualValue,
      valuePct: totalAnnualValue > 0 ? (annualValue / totalAnnualValue) * 100 : 0,
      policy: policies[cls],
    };
  });

  return { enriched, summary, totalAnnualValue };
}

export function getStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'agotado':
      return 'Agotado';
    case 'critico':
    case 'reordenar':
      return 'Pedir ahora';
    case 'optimo':
      return 'Stock OK';
  }
}

export function getSeedProductsCatalog(): ProductInput[] {
  return [
    {
      sku: 'LOB-101',
      name: 'Café Molido de Altura 500 g',
      category: 'Abarrotes',
      unit: 'pza',
      supplier: 'Tostadores del Sur',
      unitCost: 85.0,
      salePrice: 120.0,
      currentStock: 10,
      annualDemand: 1200,
      orderCost: 45,
      holdingCost: 12,
      leadTimeDays: 4,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 30,
    },
    {
      sku: 'LOB-102',
      name: 'Refresco Cola 600 ml (Pack 12)',
      category: 'Bebidas',
      unit: 'paq',
      supplier: 'Embotelladora del Valle',
      unitCost: 144.0,
      salePrice: 195.0,
      currentStock: 48,
      annualDemand: 2400,
      orderCost: 60,
      holdingCost: 18,
      leadTimeDays: 3,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 40,
    },
    {
      sku: 'LOB-103',
      name: 'Leche Entera 1 Litro',
      category: 'Lácteos',
      unit: 'pza',
      supplier: 'Lácteos La Sierra',
      unitCost: 19.0,
      salePrice: 27.0,
      currentStock: 18,
      annualDemand: 3650,
      orderCost: 50,
      holdingCost: 6.5,
      leadTimeDays: 2,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 18,
    },
    {
      sku: 'LOB-104',
      name: 'Pan de Caja Blanco',
      category: 'Panadería',
      unit: 'paq',
      supplier: 'Panificadora Norte',
      unitCost: 32.0,
      salePrice: 46.0,
      currentStock: 8,
      annualDemand: 2190,
      orderCost: 40,
      holdingCost: 9.0,
      leadTimeDays: 2,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 22,
    },
    {
      sku: 'LOB-105',
      name: 'Aceite Vegetal 900 ml',
      category: 'Abarrotes',
      unit: 'pza',
      supplier: 'Abarrotera Central',
      unitCost: 34.0,
      salePrice: 48.0,
      currentStock: 56,
      annualDemand: 1460,
      orderCost: 75,
      holdingCost: 7.5,
      leadTimeDays: 4,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 24,
    },
    {
      sku: 'LOB-106',
      name: 'Papas Fritas Clásicas 45 g',
      category: 'Botanas',
      unit: 'pza',
      supplier: 'Botanas Sol',
      unitCost: 9.8,
      salePrice: 17.0,
      currentStock: 110,
      annualDemand: 4015,
      orderCost: 45,
      holdingCost: 2.8,
      leadTimeDays: 3,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 10,
    },
    {
      sku: 'LOB-107',
      name: 'Agua Purificada 1.5 L',
      category: 'Bebidas',
      unit: 'pza',
      supplier: 'Embotelladora del Valle',
      unitCost: 7.5,
      salePrice: 14.0,
      currentStock: 18,
      annualDemand: 3650,
      orderCost: 55,
      holdingCost: 2.4,
      leadTimeDays: 3,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 9,
    },
    {
      sku: 'LOB-108',
      name: 'Papel Higiénico 4 Rollos',
      category: 'Higiene',
      unit: 'paq',
      supplier: 'Distribuidora Limpia',
      unitCost: 24.0,
      salePrice: 35.0,
      currentStock: 29,
      annualDemand: 1277,
      orderCost: 55,
      holdingCost: 5.2,
      leadTimeDays: 4,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
      shortageCost: 16,
    },
  ];
}
