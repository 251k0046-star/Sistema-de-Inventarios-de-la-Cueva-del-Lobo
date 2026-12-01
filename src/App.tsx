import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Calculator,
  LogOut,
  Package,
  Plus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { InventoryView } from './components/InventoryView';
import { KardexView } from './components/KardexView';
import { LaboratoryView } from './components/LaboratoryView';
import { MovementModal } from './components/MovementModal';
import { ProductModal } from './components/ProductModal';
import { auth, googleProvider } from './lib/firebase';
import {
  createProduct,
  deleteProduct,
  ensureStoreAndProfile,
  recordMovementAtomic,
  seedDemoCatalog,
  subscribeToMovements,
  subscribeToProducts,
  subscribeToStore,
  updateProduct,
} from './lib/inventoryService';
import { computeAbcClassification } from './lib/operationsResearch';
import type {
  InventoryMovement,
  MovementType,
  Product,
  ProductInput,
  StoreConfig,
} from './types/inventory';

type TabKey = 'inventario' | 'costos' | 'movimientos';

function WolfEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#F59E0B" />
      <path
        d="M10 12L14 15.5L18 11L22 15.5L26 12L24.5 22L18 27L11.5 22L10 12Z"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 19.5L16.5 20.5M21.5 19.5L19.5 20.5"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [storeId, setStoreId] = useState<string | null>(null);
  const [store, setStore] = useState<StoreConfig | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('inventario');
  const [labProductId, setLabProductId] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [movementProduct, setMovementProduct] = useState<Product | null>(null);
  const [movementType, setMovementType] = useState<MovementType>('entrada');
  const [movementQty, setMovementQty] = useState<number | undefined>(undefined);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setStoreId(null);
        setStore(null);
        setProducts([]);
        setMovements([]);
        return;
      }
      setDataLoading(true);
      try {
        const resolvedStoreId = await ensureStoreAndProfile(nextUser);
        setStoreId(resolvedStoreId);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Error al iniciar la tienda.');
        setDataLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !storeId) return;
    setDataLoading(true);
    let gotProducts = false;
    const unsubStore = subscribeToStore(storeId, (s) => {
      setStore(s);
    });
    const unsubProducts = subscribeToProducts(storeId, user.uid, (rows) => {
      setProducts(rows);
      if (!gotProducts) {
        gotProducts = true;
        setDataLoading(false);
      }
    });
    const unsubMovements = subscribeToMovements(storeId, user.uid, (rows) => {
      setMovements(rows);
    });

    return () => {
      unsubStore();
      unsubProducts();
      unsubMovements();
    };
  }, [user, storeId]);

  const workingDays = store?.workingDaysPerYear ?? 365;
  const currency = store?.currencySymbol ?? '$';

  const { enriched } = useMemo(
    () => computeAbcClassification(products, workingDays),
    [products, workingDays]
  );

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSaveProduct = async (input: ProductInput, existingId?: string) => {
    if (!storeId || !user) return;
    if (existingId) {
      await updateProduct(storeId, existingId, input);
    } else {
      await createProduct(storeId, user.uid, input);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!storeId) return;
    await deleteProduct(storeId, productId);
  };

  const handleSeedDemo = async () => {
    if (!storeId || !user) return;
    setSeeding(true);
    try {
      await seedDemoCatalog(storeId, user.uid, products);
    } finally {
      setSeeding(false);
    }
  };

  const handleQuickSell = async (product: Product) => {
    if (!storeId || !user || product.currentStock < 1) return;
    await recordMovementAtomic(storeId, user.uid, product, 'salida', 1, 'Venta rápida en tienda');
  };

  const handleSubmitMovement = async (
    product: Product,
    type: MovementType,
    quantity: number,
    reason: string
  ) => {
    if (!storeId || !user) return;
    await recordMovementAtomic(storeId, user.uid, product, type, quantity, reason);
  };

  const openNewProductModal = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  const openMovementModalFor = (
    product?: Product | null,
    type: MovementType = 'entrada',
    qty?: number
  ) => {
    setMovementProduct(product || products[0] || null);
    setMovementType(type);
    setMovementQty(qty);
    setMovementModalOpen(true);
  };

  const inspectInLab = (productId: string) => {
    setLabProductId(productId);
    setActiveTab('costos');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-500">Cargando Cueva del Lobo...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 space-y-6 shadow-sm">
          <div className="flex items-center gap-3">
            <WolfEmblem className="w-10 h-10" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Cueva del Lobo</h1>
              <p className="text-xs text-slate-500">
                Inventarios con Modelos Determinísticos
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Controla las existencias de tu tienda y equilibra los costos de preparación,
            conservación y déficit de forma sencilla con base de datos en la nube.
          </p>

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="w-full py-3 px-4 text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 disabled:opacity-50 transition-colors"
          >
            {signingIn ? 'Conectando...' : 'Entrar con Google'}
          </button>
        </div>
      </div>
    );
  }

  const storeTitle = store?.name || 'Cueva del Lobo';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Single Clean Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 print:hidden">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <WolfEmblem className="w-9 h-9 shrink-0" />
            <span className="text-lg font-bold tracking-tight whitespace-nowrap">
              {storeTitle}
            </span>
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto" aria-label="Navegación">
            <button
              type="button"
              onClick={() => setActiveTab('inventario')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'inventario'
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Package className="w-4 h-4" />
              Inventario
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('costos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'costos'
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Calculator className="w-4 h-4" />
              Equilibrio de Costos
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('movimientos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'movimientos'
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              Entradas y Salidas
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openNewProductModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 bg-amber-400 rounded-xl hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Agregar Producto
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'inventario' && (
          <InventoryView
            products={enriched}
            currency={currency}
            loading={dataLoading}
            onEdit={openEditProductModal}
            onQuickSell={handleQuickSell}
            onQuickReorder={(item) =>
              openMovementModalFor(item, 'entrada', Math.max(1, item.or.eoqUnits))
            }
            onInspect={inspectInLab}
            onDelete={handleDeleteProduct}
            onSeedDemo={handleSeedDemo}
            onOpenNewProduct={openNewProductModal}
            seeding={seeding}
          />
        )}

        {activeTab === 'costos' && (
          <LaboratoryView
            products={enriched}
            selectedProductId={labProductId}
            onSelectProduct={setLabProductId}
            workingDaysPerYear={workingDays}
            currency={currency}
            onSaveProductParams={(id, updated) => updateProduct(storeId!, id, updated)}
          />
        )}

        {activeTab === 'movimientos' && (
          <KardexView
            movements={movements}
            currency={currency}
            onOpenNewMovement={() => openMovementModalFor(products[0] || null, 'entrada')}
            hasProducts={products.length > 0}
          />
        )}
      </main>

      <ProductModal
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveProduct}
        initialProduct={editingProduct}
        defaultOrderCost={store?.defaultOrderCost ?? 55}
        workingDaysPerYear={workingDays}
        currency={currency}
      />

      <MovementModal
        isOpen={movementModalOpen}
        onClose={() => setMovementModalOpen(false)}
        products={products}
        preselectedProduct={movementProduct}
        preselectedType={movementType}
        preselectedQuantity={movementQty}
        workingDaysPerYear={workingDays}
        onSubmitMovement={handleSubmitMovement}
      />
    </div>
  );
}
