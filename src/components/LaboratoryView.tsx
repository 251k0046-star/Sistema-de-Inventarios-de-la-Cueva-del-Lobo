import { RotateCcw, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { calculateProductOR } from '../lib/operationsResearch';
import type { EnrichedProduct, ProductInput } from '../types/inventory';
import { EoqCostCurveChart } from './Charts';

interface LaboratoryViewProps {
  products: EnrichedProduct[];
  selectedProductId: string | null;
  onSelectProduct: (id: string) => void;
  workingDaysPerYear: number;
  currency: string;
  onSaveProductParams: (productId: string, updated: ProductInput) => Promise<void>;
}

export function LaboratoryView({
  products,
  selectedProductId,
  onSelectProduct,
  workingDaysPerYear,
  currency,
  onSaveProductParams,
}: LaboratoryViewProps) {
  const activeProduct =
    products.find((p) => p.id === selectedProductId) || products[0] || null;

  const [D, setD] = useState(1200);
  const [S, setS] = useState(45);
  const [H, setH] = useState(12);
  const [B, setB] = useState(30);
  const [L, setL] = useState(4);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!activeProduct) return;
    setD(activeProduct.annualDemand);
    setS(activeProduct.orderCost);
    setH(activeProduct.holdingCost);
    setB(activeProduct.shortageCost ?? 18);
    setL(activeProduct.leadTimeDays);
    setSavedBanner(false);
  }, [activeProduct?.id]);

  const resetToStored = () => {
    if (!activeProduct) return;
    setD(activeProduct.annualDemand);
    setS(activeProduct.orderCost);
    setH(activeProduct.holdingCost);
    setB(activeProduct.shortageCost ?? 18);
    setL(activeProduct.leadTimeDays);
    setSavedBanner(false);
  };

  const sim = calculateProductOR(
    {
      unitCost: activeProduct?.unitCost ?? 20,
      salePrice: activeProduct?.salePrice ?? 30,
      currentStock: activeProduct?.currentStock ?? 20,
      annualDemand: D,
      orderCost: S,
      holdingCost: H,
      shortageCost: B,
      leadTimeDays: L,
      demandStdDevDaily: 0,
      serviceLevelZ: 0,
    },
    workingDaysPerYear
  );

  const handleSaveToDb = async () => {
    if (!activeProduct) return;
    setSaving(true);
    try {
      await onSaveProductParams(activeProduct.id, {
        sku: activeProduct.sku,
        name: activeProduct.name,
        category: activeProduct.category,
        unit: activeProduct.unit,
        supplier: activeProduct.supplier,
        unitCost: activeProduct.unitCost,
        salePrice: activeProduct.salePrice,
        currentStock: activeProduct.currentStock,
        annualDemand: D,
        orderCost: S,
        holdingCost: H,
        shortageCost: B,
        leadTimeDays: L,
        demandStdDevDaily: 0,
        serviceLevelZ: 0,
      });
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  const dailyDemand = D / Math.max(1, workingDaysPerYear);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Equilibrio de Costos: Preparación, Conservación y Déficit
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mueve los controles para ver cómo cambian la cantidad óptima a pedir (Q*) y el punto de reorden (ROP).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {products.length > 0 && (
            <select
              value={activeProduct?.id || ''}
              onChange={(e) => onSelectProduct(e.target.value)}
              className="px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white min-w-[220px]"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={resetToStored}
            disabled={!activeProduct}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar
          </button>
          {activeProduct && (
            <button
              type="button"
              onClick={handleSaveToDb}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar en Producto'}
            </button>
          )}
        </div>
      </div>

      {savedBanner && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
          Parámetros guardados en la base de datos para {activeProduct?.name}.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Datos del problema</h3>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-700">Demanda al año (D)</label>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{D} u.</span>
              </div>
              <input
                type="range"
                min="100"
                max="10000"
                step="50"
                value={D}
                onChange={(e) => setD(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-700">Costo de preparación / pedir (S)</label>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {currency}{S}
                </span>
              </div>
              <input
                type="range"
                min="5"
                max="250"
                step="5"
                value={S}
                onChange={(e) => setS(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-700">Costo de conservación / guardar (H)</label>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {currency}{H} /u·año
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                step="0.5"
                value={H}
                onChange={(e) => setH(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-700">Costo de déficit / faltante (B)</label>
                <span className="font-mono font-bold text-amber-800 tabular-nums">
                  {currency}{B} /u·año
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                step="1"
                value={B}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-700">Días de entrega del proveedor (L)</label>
                <span className="font-mono font-bold text-slate-900 tabular-nums">{L} días</span>
              </div>
              <input
                type="range"
                min="1"
                max="30"
                step="1"
                value={L}
                onChange={(e) => setL(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-2 text-xs">
            <div className="font-semibold text-slate-900">Fórmulas paso a paso</div>
            <div className="font-mono bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-slate-700 tabular-nums">
              <div>Q* = √(2·{D}·{S} / {H}) = <strong>{sim.eoqExact.toFixed(1)} u.</strong></div>
              <div>Q*_déf = Q*·√(({H}+{B})/{B}) = <strong className="text-amber-800">{sim.eoqWithShortageExact.toFixed(1)} u.</strong></div>
              <div>Faltante máx (b*) = <strong>{sim.maxShortageUnits.toFixed(1)} u.</strong></div>
              <div>ROP = ({dailyDemand.toFixed(1)} u/día · {L}d) = <strong className="text-blue-700">{Math.round(sim.reorderPoint)} u.</strong></div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                1. Modelo EOQ Sin Déficit
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Pedir cada vez</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {sim.eoqUnits} u.
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Costo total anual</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {currency}{sim.totalManagementCost.toFixed(2)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-600 pt-2 border-t border-slate-100 flex justify-between font-mono tabular-nums">
                <span>Preparación: {currency}{sim.annualOrderingCost.toFixed(2)}</span>
                <span>Conservación: {currency}{sim.annualHoldingCost.toFixed(2)}</span>
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wide text-amber-900">
                2. Modelo EOQ Con Déficit (B={currency}{B})
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-amber-800">Pedir cada vez</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-amber-900">
                    {sim.eoqWithShortageUnits} u.
                  </div>
                </div>
                <div>
                  <div className="text-xs text-amber-800">Costo total anual</div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-amber-900">
                    {currency}{sim.totalCostWithShortage.toFixed(2)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-amber-800 pt-2 border-t border-amber-200/70 flex justify-between font-mono tabular-nums">
                <span>Déficit máx b*: {sim.maxShortageUnits.toFixed(1)} u.</span>
                <span>Ahorro: {currency}{Math.max(0, sim.totalManagementCost - sim.totalCostWithShortage).toFixed(2)}/año</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Punto de equilibrio entre Costo de Preparación y Costo de Conservación
            </h3>
            <EoqCostCurveChart D={D} S={S} H={H} metrics={sim} currency={currency} />
          </div>
        </div>
      </div>
    </div>
  );
}
