import { Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SERVICE_LEVEL_OPTIONS } from '../lib/operationsResearch';
import type { StoreConfig } from '../types/inventory';

interface SettingsViewProps {
  store: StoreConfig | null;
  onSaveSettings: (settings: {
    name: string;
    defaultOrderCost: number;
    defaultServiceLevelZ: number;
    workingDaysPerYear: number;
    currencySymbol: string;
  }) => Promise<void>;
}

export function SettingsView({ store, onSaveSettings }: SettingsViewProps) {
  const [name, setName] = useState('Cueva del Lobo');
  const [defaultOrderCost, setDefaultOrderCost] = useState(55);
  const [defaultServiceLevelZ, setDefaultServiceLevelZ] = useState(1.65);
  const [workingDaysPerYear, setWorkingDaysPerYear] = useState(365);
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!store) return;
    setName(store.name);
    setDefaultOrderCost(store.defaultOrderCost);
    setDefaultServiceLevelZ(store.defaultServiceLevelZ);
    setWorkingDaysPerYear(store.workingDaysPerYear);
    setCurrencySymbol(store.currencySymbol);
  }, [store]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await onSaveSettings({
        name,
        defaultOrderCost,
        defaultServiceLevelZ,
        workingDaysPerYear,
        currencySymbol,
      });
      setMessage('Configuración de la tienda guardada en Firestore.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Error al guardar configuración.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Parámetros globales de la tienda
          </h2>
          <p className="text-xs text-slate-500">
            Valores predeterminados utilizados por los modelos matemáticos del sistema.
          </p>
        </div>

        {message && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800">
            {message}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nombre del establecimiento
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Símbolo de moneda
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Días operativos / año
              </label>
              <input
                type="number"
                min={1}
                max={366}
                required
                value={workingDaysPerYear}
                onChange={(e) => setWorkingDaysPerYear(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Costo estándar por pedido (S)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                required
                value={defaultOrderCost}
                onChange={(e) => setDefaultOrderCost(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nivel de servicio base (Z)
              </label>
              <select
                value={defaultServiceLevelZ}
                onChange={(e) => setDefaultServiceLevelZ(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                {SERVICE_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.z} value={opt.z}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </form>

      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Referencia matemática de Investigación de Operaciones
          </h2>
          <p className="text-xs text-slate-500">
            Formulación implementada en el motor de cálculo de Cueva del Lobo.
          </p>
        </div>

        <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900">
              1. Modelo EOQ de Wilson (Lote Económico de Pedido)
            </div>
            <p>
              Minimiza la suma del costo anual de emitir pedidos y el costo anual de mantener inventario en estantería o bodega:
            </p>
            <div className="font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900">
              Q* = √(2 · D · S / H) &nbsp;·&nbsp; CT(Q*) = (D / Q*)·S + (Q* / 2 + SS)·H
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-900">
              2. Modelo EOQ con Déficit Planeado (Costo de Faltante B)
            </div>
            <p>
              Permite faltantes temporales controlados cuando el costo de mantener (H) es elevado frente al costo de déficit por unidad/año (B):
            </p>
            <div className="font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900">
              Q*_d = Q* · √((H + B) / B) &nbsp;·&nbsp; b* = Q*_d · H / (H + B)
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-900">
              3. Stock de Seguridad y Punto de Reorden (Demanda Estocástica)
            </div>
            <p>
              Protege a la mini tienda frente a la variabilidad diaria de la demanda (σ_d) durante el tiempo de entrega del proveedor (L):
            </p>
            <div className="font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900">
              SS = Z · σ_d · √L &nbsp;·&nbsp; ROP = (D / Días_año) · L + SS
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-semibold text-slate-900">
              4. Clasificación ABC de Pareto (80–15–5)
            </div>
            <p>
              Ordena los artículos de mayor a menor valor de consumo anual (D · C). Los artículos Clase A concentran hasta el 80% del capital anual movilizado, Clase B del 80% al 95%, y Clase C el 5% restante.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
