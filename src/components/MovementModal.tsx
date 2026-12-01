import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { calculateProductOR } from '../lib/operationsResearch';
import { validateMovementInput } from '../lib/validation';
import type { MovementType, Product } from '../types/inventory';

interface MovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  preselectedProduct?: Product | null;
  preselectedType?: MovementType;
  preselectedQuantity?: number;
  workingDaysPerYear: number;
  onSubmitMovement: (
    product: Product,
    type: MovementType,
    quantity: number,
    reason: string
  ) => Promise<void>;
}

export function MovementModal({
  isOpen,
  onClose,
  products,
  preselectedProduct,
  preselectedType = 'entrada',
  preselectedQuantity,
  workingDaysPerYear,
  onSubmitMovement,
}: MovementModalProps) {
  const [productId, setProductId] = useState<string>('');
  const [type, setType] = useState<MovementType>(preselectedType);
  const [quantity, setQuantity] = useState<number>(1);
  const [reason, setReason] = useState<string>('Recepción de mercancía');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    const chosen = preselectedProduct || products[0] || null;
    setProductId(chosen?.id || '');
    setType(preselectedType);
    if (preselectedQuantity !== undefined) {
      setQuantity(preselectedQuantity);
    } else if (chosen && preselectedType === 'entrada') {
      const or = calculateProductOR(chosen, workingDaysPerYear);
      setQuantity(Math.max(1, or.eoqUnits));
    } else {
      setQuantity(1);
    }
    setReason(
      preselectedType === 'entrada'
        ? 'Recepción de lote a proveedor'
        : preselectedType === 'salida'
          ? 'Venta en mostrador'
          : 'Conteo físico de inventario'
    );
  }, [isOpen, preselectedProduct, preselectedType, preselectedQuantity, products, workingDaysPerYear]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === productId) || null;
  const selectedOR = selectedProduct
    ? calculateProductOR(selectedProduct, workingDaysPerYear)
    : null;

  const previewCheck = selectedProduct
    ? validateMovementInput(type, quantity, selectedProduct.currentStock, reason)
    : null;

  const handleTypeChange = (nextType: MovementType) => {
    setType(nextType);
    if (nextType === 'entrada') {
      setReason('Recepción de lote a proveedor');
      if (selectedOR) setQuantity(Math.max(1, selectedOR.eoqUnits));
    } else if (nextType === 'salida') {
      setReason('Venta en mostrador');
      setQuantity(1);
    } else {
      setReason('Ajuste por conteo físico');
      if (selectedProduct) setQuantity(selectedProduct.currentStock);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      setErrorMsg('Selecciona un producto válido.');
      return;
    }
    const check = validateMovementInput(type, quantity, selectedProduct.currentStock, reason);
    if (!check.valid) {
      setErrorMsg(check.error || 'Verifica los datos del movimiento.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSubmitMovement(selectedProduct, type, quantity, reason);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo registrar el movimiento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movement-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 id="movement-modal-title" className="text-base font-bold">
              Registrar Entrada o Salida
            </h2>
            <p className="text-xs text-slate-300">
              Actualiza el inventario al instante y guarda el movimiento en la base de datos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Producto</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — Stock: {p.currentStock}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tipo de operación</label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
              {(['entrada', 'salida', 'ajuste'] as MovementType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTypeChange(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    type === t
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'entrada' ? 'Entrada (Compra)' : t === 'salida' ? 'Salida (Venta)' : 'Ajuste físico'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                {type === 'ajuste' ? 'Nuevo conteo físico total' : 'Cantidad'}
              </label>
              {type === 'entrada' && selectedOR && (
                <button
                  type="button"
                  onClick={() => setQuantity(selectedOR.eoqUnits)}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  Usar lote óptimo Q* ({selectedOR.eoqUnits})
                </button>
              )}
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Concepto / Motivo</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Venta mostrador o Compra a proveedor"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {selectedProduct && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500">Existencia actual: </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {selectedProduct.currentStock}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Existencia nueva: </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    previewCheck?.valid ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {previewCheck?.valid ? previewCheck.newStock : 'Inválido'}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !selectedProduct}
              className="px-5 py-2 text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {saving ? 'Guardando...' : 'Confirmar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
