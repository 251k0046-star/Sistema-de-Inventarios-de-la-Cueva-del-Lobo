import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  InventoryMovement,
  MovementType,
  Product,
  ProductInput,
  StoreConfig,
} from '../types/inventory';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getSeedProductsCatalog } from './operationsResearch';
import { LIMITS, validateMovementInput, validateProductInput } from './validation';

export async function ensureStoreAndProfile(user: User): Promise<string> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const storeId = uid;
  const storePath = `stores/${storeId}`;

  const userRef = doc(db, 'users', uid);
  let userExists = false;
  try {
    const userSnap = await getDoc(userRef);
    userExists = userSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userExists) {
    const displayName =
      (user.displayName || 'Docente Operativo').trim().slice(0, LIMITS.displayName.max) || 'Docente';
    try {
      await setDoc(userRef, {
        uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  const storeRef = doc(db, 'stores', storeId);
  let storeExists = false;
  try {
    const storeSnap = await getDoc(storeRef);
    storeExists = storeSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, storePath);
  }

  if (!storeExists) {
    try {
      await setDoc(storeRef, {
        name: 'Cueva del Lobo',
        ownerId: uid,
        defaultOrderCost: 55,
        defaultServiceLevelZ: 1.65,
        workingDaysPerYear: 365,
        currencySymbol: '$',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, storePath);
    }
  }

  return storeId;
}

export function subscribeToStore(
  storeId: string,
  onData: (store: StoreConfig | null) => void
): Unsubscribe {
  const path = `stores/${storeId}`;
  return onSnapshot(
    doc(db, 'stores', storeId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData({ id: snapshot.id, ...(snapshot.data() as Omit<StoreConfig, 'id'>) });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToProducts(
  storeId: string,
  ownerId: string,
  onData: (products: Product[]) => void
): Unsubscribe {
  const path = `stores/${storeId}/products`;
  const q = query(
    collection(db, 'stores', storeId, 'products'),
    where('ownerId', '==', ownerId)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: Product[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Product, 'id'>),
      }));
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToMovements(
  storeId: string,
  ownerId: string,
  onData: (movements: InventoryMovement[]) => void
): Unsubscribe {
  const path = `stores/${storeId}/movements`;
  const q = query(
    collection(db, 'stores', storeId, 'movements'),
    where('ownerId', '==', ownerId),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: InventoryMovement[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InventoryMovement, 'id'>),
        }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
          const tb = b.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
          return tb - ta;
        });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createProduct(
  storeId: string,
  ownerId: string,
  input: ProductInput
): Promise<string> {
  const { valid, errors, sanitized } = validateProductInput(input);
  if (!valid) {
    throw new Error(errors.join(' '));
  }
  const newDocRef = doc(collection(db, 'stores', storeId, 'products'));
  const path = `stores/${storeId}/products/${newDocRef.id}`;
  try {
    await setDoc(newDocRef, {
      ...sanitized,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(
  storeId: string,
  productId: string,
  input: ProductInput
): Promise<void> {
  const { valid, errors, sanitized } = validateProductInput(input);
  if (!valid) {
    throw new Error(errors.join(' '));
  }
  const path = `stores/${storeId}/products/${productId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId, 'products', productId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(storeId: string, productId: string): Promise<void> {
  const path = `stores/${storeId}/products/${productId}`;
  try {
    await deleteDoc(doc(db, 'stores', storeId, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordMovementAtomic(
  storeId: string,
  ownerId: string,
  product: Product,
  type: MovementType,
  quantity: number,
  reason: string
): Promise<void> {
  const check = validateMovementInput(type, quantity, product.currentStock, reason);
  if (!check.valid) {
    throw new Error(check.error || 'Datos de movimiento inválidos.');
  }

  const batch = writeBatch(db);
  const productRef = doc(db, 'stores', storeId, 'products', product.id);
  const movementRef = doc(collection(db, 'stores', storeId, 'movements'));

  batch.update(productRef, {
    currentStock: check.newStock,
    updatedAt: serverTimestamp(),
  });

  batch.set(movementRef, {
    productId: product.id,
    productName: product.name.slice(0, LIMITS.name.max),
    sku: product.sku.slice(0, LIMITS.sku.max),
    type,
    quantity: check.cleanQty,
    previousStock: Number(product.currentStock.toFixed(2)),
    newStock: check.newStock,
    unitCostAtTime: Number(product.unitCost.toFixed(2)),
    reason: check.cleanReason,
    ownerId,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/movements/${movementRef.id}`);
  }
}

export async function seedDemoCatalog(
  storeId: string,
  ownerId: string,
  existingProducts: Product[]
): Promise<number> {
  const existingSkus = new Set(existingProducts.map((p) => p.sku.toUpperCase()));
  const catalog = getSeedProductsCatalog().filter(
    (item) => !existingSkus.has(item.sku.toUpperCase())
  );

  if (catalog.length === 0) {
    return 0;
  }

  const batch = writeBatch(db);
  for (const item of catalog) {
    const { valid, sanitized } = validateProductInput(item);
    if (!valid) continue;
    const prodRef = doc(collection(db, 'stores', storeId, 'products'));
    batch.set(prodRef, {
      ...sanitized,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return catalog.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/products`);
  }
}

export async function updateStoreSettings(
  storeId: string,
  settings: {
    name: string;
    defaultOrderCost: number;
    defaultServiceLevelZ: number;
    workingDaysPerYear: number;
    currencySymbol: string;
  }
): Promise<void> {
  const cleanName = settings.name.trim().slice(0, LIMITS.storeName.max);
  const cleanCurrency = settings.currencySymbol.trim().slice(0, LIMITS.currencySymbol.max) || '$';
  if (cleanName.length < LIMITS.storeName.min) {
    throw new Error('El nombre de la tienda debe tener al menos 2 caracteres.');
  }
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId), {
      name: cleanName,
      defaultOrderCost: Math.max(0, Math.min(1_000_000, Number(settings.defaultOrderCost) || 0)),
      defaultServiceLevelZ: Math.max(0, Math.min(5, Number(settings.defaultServiceLevelZ) || 1.65)),
      workingDaysPerYear: Math.max(1, Math.min(366, Math.round(Number(settings.workingDaysPerYear) || 365))),
      currencySymbol: cleanCurrency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
