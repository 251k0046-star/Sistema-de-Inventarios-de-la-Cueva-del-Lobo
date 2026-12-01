import { ArrowRight, PackagePlus } from 'lucide-react';
import { getStatusLabel } from '../lib/operationsResearch';
import type { AbcSummaryRow, EnrichedProduct } from '../types/inventory';
import { AbcParetoChart } from './Charts';

interface OverviewViewProps {
  enrichedProducts: EnrichedProduct[];
  abcSummary: AbcSummaryRow[];
  totalAnnualValue: number;
  currency: string;
  loading: boolean;
  onQuickReorder: (product: EnrichedProduct) => void;
  onInspectInLab: (productId: string) => void;
  onSeedDemo: () => Promise<void>;
  onOpenNewProduct: () => void;
  seeding: boolean;
}

export function OverviewView({
  enrichedProducts,
  abcSummary,
  totalAnnualValue,
  currency,
  loading,
  onQuickReorder,
  onInspectInLab,
  onSeedDemo,
  onOpenNewProduct,
  seeding,
}: OverviewViewProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (enrichedProducts.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto mt-6 space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Base de datos de Cueva del Lobo lista para iniciar
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Aún no hay artículos registrados en Firestore. Puedes agregar tu primer producto
          manualmente o cargar el catálogo inicial de demostración (12 SKUs reales de mini tienda)
          para analizar de inmediato los modelos EOQ, Punto de Reorden y Clasificación ABC.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={seeding}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {seeding ? 'Cargando catálogo...' : 'Cargar catálogo demo (12 SKUs)'}
          </button>
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Crear primer producto
          </button>
        </div>
      </div>
    );
  }

  const totalStockValue = enrichedProducts.reduce((s, p) => s + p.or.stockValue, 0);
  const totalOptimalManagementCost = enrichedProducts.reduce(
    (s, p) => s + p.or.totalManagementCost,
    0
  );
  const alertProducts = enrichedProducts.filter(
    (p) => p.or.status === 'agotado' || p.or.status === 'critico' || p.or.status === 'reordenar'
  );
  const avgTurnover =
    enrichedProducts.reduce((s, p) => s + p.or.turnoverRate, 0) / enrichedProducts.length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Valor del inventario actual</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {currency}
            {totalStockValue.toLocaleString('es-MX', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {enrichedProducts.length} SKUs activos en tienda
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Costo anual óptimo (CT*)</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {currency}
            {totalOptimalManagementCost.toLocaleString('es-MX', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div className="text-xs text-slate-500">Ordenar + mantener bajo política EOQ</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Artículos en alerta (I ≤ ROP)</div>
          <div
            className={`text-2xl font-semibold font-mono tabular-nums ${
              alertProducts.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {alertProducts.length}
          </div>
          <div className="text-xs text-slate-500">
            {alertProducts.length > 0
              ? 'Requieren emisión de pedido EOQ'
              : 'Todos los SKUs sobre punto de reorden'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Rotación promedio teórica</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {avgTurnover.toFixed(1)}x
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            Consumo anual: {currency}
            {totalAnnualValue.toLocaleString('es-MX', { maximumFractionDigits: 0 })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Clasificación ABC (Principio de Pareto)
              </h2>
              <p className="text-xs text-slate-500">
                Priorización por valor de consumo anual (D × C) para enfocar el control de tienda.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              Base: {currency}
              {totalAnnualValue.toLocaleString('es-MX', { maximumFractionDigits: 0 })}/año
            </span>
          </div>

          <AbcParetoChart products={enrichedProducts} currency={currency} />

          <div className="overflow-x-auto border-t border-slate-100 pt-4">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-medium">Estrato</th>
                  <th className="py-2 px-3 font-medium text-right">SKUs</th>
                  <th className="py-2 px-3 font-medium text-right">% Valor</th>
                  <th className="py-2 pl-3 font-medium">Política recomendada IO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {abcSummary.map((row) => (
                  <tr key={row.abcClass} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                      Clase {row.abcClass}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {row.itemCount} ({row.itemPct.toFixed(0)}%)
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                      {row.valuePct.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 text-slate-600">{row.policy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Alertas de reabastecimiento (I ≤ ROP)
              </h2>
              <p className="text-xs text-slate-500">
                Productos que alcanzaron su punto de reorden considerando tiempo de entrega L.
              </p>
            </div>
          </div>

          {alertProducts.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No hay productos por debajo de su punto de reorden en este momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {alertProducts.map((item) => {
                const statusTextColor =
                  item.or.status === 'agotado' || item.or.status === 'critico'
                    ? 'text-red-700'
                    : 'text-amber-700';

                return (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900 truncate">
                        <span className="truncate">{item.name}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">{item.sku}</span>
                        <span aria-hidden="true">·</span>
                        <span>Clase {item.abcClass}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusTextColor}`}>
                          {getStatusLabel(item.or.status)}
                        </span>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-600 pt-0.5">
                        Stock: <strong className="text-slate-900">{item.currentStock}</strong> / ROP:{' '}
                        {item.or.reorderPoint.toFixed(1)} · Pedir Q* ={' '}
                        <strong className="text-teal-800">
                          {item.or.eoqUnits} {item.unit}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectInLab(item.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                        title="Inspeccionar en Laboratorio EOQ"
                      >
                        Ver IO
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickReorder(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
                      >
                        <PackagePlus className="w-3.5 h-3.5" />
                        Pedir Q*
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
