import { PlusCircle, Search } from 'lucide-react';
import { useState } from 'react';
import type { InventoryMovement, MovementType } from '../types/inventory';

interface KardexViewProps {
  movements: InventoryMovement[];
  currency: string;
  onOpenNewMovement: () => void;
  hasProducts: boolean;
}

export function KardexView({
  movements,
  currency,
  onOpenNewMovement,
  hasProducts,
}: KardexViewProps) {
  const [filterType, setFilterType] = useState<'todos' | MovementType>('todos');
  const [search, setSearch] = useState('');

  const filtered = movements.filter((m) => {
    if (filterType !== 'todos' && m.type !== filterType) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !m.productName.toLowerCase().includes(q) &&
      !m.sku.toLowerCase().includes(q) &&
      !m.reason.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const formatTimestamp = (ts?: { toDate?: () => Date }) => {
    if (!ts || typeof ts.toDate !== 'function') return 'Pendiente...';
    return ts.toDate().toLocaleString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por SKU, producto o motivo..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'todos', label: 'Todos' },
                { key: 'entrada', label: 'Entradas' },
                { key: 'salida', label: 'Salidas' },
                { key: 'ajuste', label: 'Ajustes' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilterType(opt.key)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterType === opt.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNewMovement}
          disabled={!hasProducts}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          Registrar Entrada / Salida
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium whitespace-nowrap">Fecha</th>
                <th className="py-3 px-4 font-medium whitespace-nowrap">SKU</th>
                <th className="py-3 px-4 font-medium">Producto y concepto</th>
                <th className="py-3 px-3 font-medium whitespace-nowrap">Tipo</th>
                <th className="py-3 px-3 font-medium text-right whitespace-nowrap">Cantidad</th>
                <th className="py-3 px-3 font-medium text-right whitespace-nowrap">Stock previo</th>
                <th className="py-3 px-3 font-medium text-right whitespace-nowrap">Nuevo stock</th>
                <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Costo unit.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    No hay movimientos registrados en el Kardex todavía.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const typeLabel =
                    m.type === 'entrada'
                      ? 'Entrada'
                      : m.type === 'salida'
                        ? 'Salida'
                        : 'Ajuste';
                  const typeColor =
                    m.type === 'entrada'
                      ? 'text-emerald-700 font-semibold'
                      : m.type === 'salida'
                        ? 'text-amber-700 font-semibold'
                        : 'text-slate-700 font-semibold';

                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {formatTimestamp(m.createdAt)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {m.sku}
                      </td>
                      <td className="py-2.5 px-4 min-w-[220px]">
                        <div className="font-medium text-slate-900">{m.productName}</div>
                        <div className="text-xs text-slate-500">{m.reason}</div>
                      </td>
                      <td className={`py-2.5 px-3 text-xs whitespace-nowrap ${typeColor}`}>
                        {typeLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {m.type === 'entrada' ? `+${m.quantity}` : m.type === 'salida' ? `-${m.quantity}` : `Δ ${m.quantity}`}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {m.previousStock}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {m.newStock}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {currency}
                        {m.unitCostAtTime.toFixed(2)}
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
