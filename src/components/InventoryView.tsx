import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Minus,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { EnrichedProduct } from '../types/inventory';

interface InventoryViewProps {
  products: EnrichedProduct[];
  currency: string;
  loading: boolean;
  onEdit: (product: EnrichedProduct) => void;
  onQuickSell: (product: EnrichedProduct) => Promise<void>;
  onQuickReorder: (product: EnrichedProduct) => void;
  onInspect: (productId: string) => void;
  onDelete: (productId: string) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  onOpenNewProduct: () => void;
  seeding: boolean;
}

export function InventoryView({
  products,
  currency,
  loading,
  onEdit,
  onQuickSell,
  onQuickReorder,
  onInspect,
  onDelete,
  onSeedDemo,
  onOpenNewProduct,
  seeding,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto mt-8 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Bienvenido a Cueva del Lobo
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Tu base de datos está lista. Carga 8 productos de ejemplo para ver cómo se equilibran los
          costos de preparación, conservación y déficit, o agrega tu primer producto.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={seeding}
            className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50"
          >
            {seeding ? 'Cargando...' : 'Cargar 8 Productos de Ejemplo'}
          </button>
          <button
            type="button"
            onClick={onOpenNewProduct}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
          >
            + Agregar Producto
          </button>
        </div>
      </div>
    );
  }

  const totalStockValue = products.reduce((s, p) => s + p.or.stockValue, 0);
  const totalAnnualCost = products.reduce((s, p) => s + p.or.totalManagementCost, 0);
  const alertCount = products.filter((p) => p.or.status !== 'optimo').length;

  const filtered = products.filter((p) => {
    if (onlyAlerts && p.or.status === 'optimo') return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !p.name.toLowerCase().includes(q) &&
      !p.sku.toLowerCase().includes(q) &&
      !p.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const handleSellOne = async (item: EnrichedProduct) => {
    if (item.currentStock < 1) return;
    setBusyId(item.id);
    try {
      await onQuickSell(item);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDelete(id);
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* 3 Simple Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500">Productos en Tienda</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {products.length} artículos
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Valor en bodega: {currency}
            {totalStockValue.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOnlyAlerts((v) => !v)}
          className={`text-left border rounded-2xl p-5 transition-colors ${
            onlyAlerts
              ? 'bg-amber-50 border-amber-400'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Necesitan Pedido Hoy</div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              alertCount > 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {alertCount} productos
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {onlyAlerts ? 'Mostrando solo pendientes (clic para ver todo)' : 'Clic para filtrar los que faltan'}
          </div>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500">Costo Óptimo Anual (EOQ)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {currency}
            {totalAnnualCost.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Equilibrio entre pedir (S) y guardar (H)
          </div>
        </div>
      </div>

      {/* Simple Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto por nombre, código o categoría..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={seeding}
            className="px-3.5 py-2 text-xs font-medium bg-white text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            {seeding ? 'Cargando...' : 'Cargar ejemplos'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {/* Super Clean & Intuitive Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4">Producto</th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Existencia</th>
                <th className="py-3.5 px-3 text-center bg-amber-50/60 text-amber-900 whitespace-nowrap">
                  Cuánto pedir (EOQ)
                </th>
                <th className="py-3.5 px-3 text-center bg-sky-50/60 text-sky-900 whitespace-nowrap">
                  Cuándo pedir (ROP)
                </th>
                <th className="py-3.5 px-3 text-center whitespace-nowrap">Estado</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap print:hidden">Opciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    No se encontraron productos.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const needsOrder = item.or.status !== 'optimo';
                  const rop = Math.round(item.or.reorderPoint);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 min-w-[210px]">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono">{item.sku}</span> · {item.category} · {currency}
                          {item.unitCost.toFixed(2)} c/u
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === item.id || item.currentStock < 1}
                            onClick={() => handleSellOne(item)}
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 print:hidden"
                            title="Vender 1 unidad"
                            aria-label={`Vender 1 de ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            className={`min-w-[3rem] text-base font-bold font-mono tabular-nums ${
                              needsOrder ? 'text-red-600' : 'text-slate-900'
                            }`}
                          >
                            {item.currentStock}
                          </span>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => onQuickReorder(item)}
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 print:hidden"
                            title="Registrar entrada o surtido"
                            aria-label={`Surtir ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center bg-amber-50/35 whitespace-nowrap">
                        <div className="font-bold font-mono tabular-nums text-amber-800">
                          {item.or.eoqUnits} unid.
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-600">
                          Con déficit (B): {item.or.eoqWithShortageUnits} u.
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center bg-sky-50/35 whitespace-nowrap">
                        <div className="font-bold font-mono tabular-nums text-blue-700">
                          ≤ {rop} unid.
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500">
                          Costo: {currency}{item.or.totalManagementCost.toFixed(0)}/año
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {needsOrder ? (
                          <button
                            type="button"
                            onClick={() => onQuickReorder(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Pedir {item.or.eoqUnits} u.
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Stock OK
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap print:hidden">
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(item.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 rounded-lg"
                            >
                              Borrar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs text-slate-600 border border-slate-200 rounded-lg"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onInspect(item.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg"
                              title="Ver equilibrio de costos"
                            >
                              <Calculator className="w-3.5 h-3.5" />
                              Costos
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                              title="Editar"
                              aria-label={`Editar ${item.name}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg"
                              title="Eliminar"
                              aria-label={`Eliminar ${item.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
