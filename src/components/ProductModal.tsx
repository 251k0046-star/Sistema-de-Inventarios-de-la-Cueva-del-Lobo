import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { calculateProductOR } from '../lib/operationsResearch';
import { validateProductInput } from '../lib/validation';
import {
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
  type ProductInput,
} from '../types/inventory';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (input: ProductInput, existingId?: string) => Promise<void>;
  initialProduct?: Product | null;
  defaultOrderCost: number;
  workingDaysPerYear: number;
  currency: string;
}

export function ProductModal({
  isOpen,
  onClose,
  onSave,
  initialProduct,
  defaultOrderCost,
  workingDaysPerYear,
  currency,
}: ProductModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Abarrotes');
  const [currentStock, setCurrentStock] = useState(20);
  const [unitCost, setUnitCost] = useState(15);
  const [annualDemand, setAnnualDemand] = useState(600);
  const [orderCost, setOrderCost] = useState(defaultOrderCost);
  const [holdingCost, setHoldingCost] = useState(6);
  const [shortageCost, setShortageCost] = useState(18);
  const [leadTimeDays, setLeadTimeDays] = useState(3);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (initialProduct) {
      setSku(initialProduct.sku);
      setName(initialProduct.name);
      setCategory(initialProduct.category);
      setCurrentStock(initialProduct.currentStock);
      setUnitCost(initialProduct.unitCost);
      setAnnualDemand(initialProduct.annualDemand);
      setOrderCost(initialProduct.orderCost);
      setHoldingCost(initialProduct.holdingCost);
      setShortageCost(initialProduct.shortageCost ?? 18);
      setLeadTimeDays(initialProduct.leadTimeDays);
    } else {
      setSku(`LOB-${Math.floor(100 + Math.random() * 899)}`);
      setName('');
      setCategory('Abarrotes');
      setCurrentStock(20);
      setUnitCost(15);
      setAnnualDemand(600);
      setOrderCost(defaultOrderCost);
      setHoldingCost(6);
      setShortageCost(18);
      setLeadTimeDays(3);
    }
  }, [isOpen, initialProduct, defaultOrderCost]);

  if (!isOpen) return null;

  const assembledInput: ProductInput = {
    sku,
    name,
    category,
    unit: initialProduct?.unit || 'unid.',
    supplier: initialProduct?.supplier || 'Proveedor General',
    unitCost,
    salePrice: initialProduct?.salePrice ?? Number((unitCost * 1.35).toFixed(2)),
    currentStock,
    annualDemand,
    orderCost,
    holdingCost,
    leadTimeDays,
    demandStdDevDaily: 0,
    serviceLevelZ: 0,
    shortageCost,
  };

  const liveOR = calculateProductOR(assembledInput, workingDaysPerYear);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateProductInput(assembledInput);
    if (!check.valid) {
      setErrorMsg(check.errors[0] || 'Revisa los datos ingresados.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave(check.sanitized, initialProduct?.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-xl">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <h2 id="product-modal-title" className="text-base font-bold">
            {initialProduct ? `Editar ${initialProduct.name}` : 'Agregar Producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre del producto *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Galletas Integrales Pack"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código (SKU) *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="LOB-101"
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Existencia actual *
              </label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={currentStock}
                onChange={(e) => setCurrentStock(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Costo unitario ({currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={unitCost}
                onChange={(e) => setUnitCost(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide text-amber-700">
              Costos del Modelo Determinístico
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Demanda anual (D)
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  value={annualDemand}
                  onChange={(e) => setAnnualDemand(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Costo preparación (S)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={orderCost}
                  onChange={(e) => setOrderCost(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Costo conservación (H)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  required
                  value={holdingCost}
                  onChange={(e) => setHoldingCost(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Costo déficit (B)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={shortageCost}
                  onChange={(e) => setShortageCost(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Días de entrega (L)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="365"
                  required
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-1">
            <div>
              Recomendación automática: pedir{' '}
              <strong className="text-amber-800 font-mono">{liveOR.eoqUnits} unidades</strong> (o{' '}
              <strong className="font-mono">{liveOR.eoqWithShortageUnits}</strong> con déficit) cada
              vez que el inventario baje a{' '}
              <strong className="text-blue-700 font-mono">
                {Math.round(liveOR.reorderPoint)} unidades
              </strong>
              .
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
