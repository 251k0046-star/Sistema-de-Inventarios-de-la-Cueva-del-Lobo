# Especificación de Seguridad Firestore — Cueva del Lobo

## 1. Invariantes de Datos (Data Invariants)
1. **Aislamiento de Propietario**: Ningún usuario puede leer, listar, crear, modificar o eliminar configuraciones de tienda, productos o movimientos de Kardex cuyo `ownerId` no coincida con `request.auth.uid` y con el `ownerId` de la tienda padre (`/stores/{storeId}`).
2. **Identidad Verificada**: Toda operación de escritura exige `request.auth != null && request.auth.token.email_verified == true`.
3. **Integridad Relacional (Master Gate)**: Un producto o movimiento en `/stores/{storeId}/...` solo puede crearse, leerse por ID o modificarse si el documento padre `/stores/{storeId}` existe y pertenece al usuario autenticado.
4. **Inmutabilidad de Campos Inmortales y Timestamps de Servidor**: `ownerId`, `uid` y `createdAt` son inmutables tras la creación; `createdAt` y `updatedAt` deben ser estrictamente iguales a `request.time`.
5. **Sincronía Atómica Kardex-Stock**: Todo movimiento en `/movements/{movementId}` debe existir junto a un producto válido y verificar mediante `getAfter()` que `currentStock` del producto actualizado coincide exactamente con `newStock` del movimiento registrado.
6. **Inmutabilidad Histórica**: Los registros del Kardex (`/movements/{movementId}`) no pueden editarse ni borrarse desde el cliente.
7. **Cero Campos Fantasma y Límites Volumétricos**: Todo documento valida `hasAll` y `hasOnly`, tipos estrictos, `size()` en cada cadena y cotas numéricas (`unitCost > 0`, `holdingCost > 0`, `currentStock >= 0`, `annualDemand >= 0`).

## 2. "Dirty Dozen" — 12 Payloads Maliciosos que Deben Recibir `PERMISSION_DENIED`
1. **Suplantación de Propietario (`ownerId` ajeno)**: Crear producto con `ownerId: "otro_uid_123"`.
2. **Correo No Verificado**: Intentar escribir con `request.auth.token.email_verified == false`.
3. **Inyección de Campo Fantasma (Shadow Write)**: Crear o actualizar producto añadiendo `{ isAdmin: true }` o `{ discountSecret: 99 }`.
4. **Desbordamiento de String (Denial of Wallet)**: Crear producto con `name` de 5,000 caracteres o `productId` de 300 caracteres.
5. **ID Malformado (Path Poisoning)**: Intentar crear `/products/../../admin` o SKU con caracteres inválidos `"SKU$#!"`.
6. **Stock Negativo**: Actualizar `currentStock: -10` o `holdingCost: 0`.
7. **Timestamp Falsificado**: Enviar `createdAt: Timestamp(2020-01-01)` distinto de `request.time`.
8. **Mutación de Campo Inmortal**: Intentar cambiar `ownerId` o `createdAt` en un `update` de producto.
9. **Actualización Parcial No Autorizada**: Intentar modificar `sku` usando una acción de solo movimiento de stock, o mutar un movimiento histórico de Kardex (`update`/`delete` en `/movements`).
10. **Movimiento Huérfano**: Crear un movimiento en `/movements` apuntando a un `productId` inexistente.
11. **Desincronización Kardex-Stock**: Crear un movimiento con `newStock: 50` sin actualizar atómicamente `product.currentStock` a `50` en el mismo lote (`getAfter` falla).
12. **Lectura / Listado Masivo Sin Filtro**: Ejecutar `list` en `/stores` o `/products` sin `where('ownerId', '==', auth.uid)` o leyendo la tienda de otro usuario.
