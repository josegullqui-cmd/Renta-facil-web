# RentaFácil Firestore Security Specification

## 1. Data Invariants
1. **Single Verified Owner Gate**: Only the authenticated, email-verified landlord (`request.auth.token.email == 'josegullqui27@gmail.com' && request.auth.token.email_verified == true`) accessing their own `users/{userId}` tree (`request.auth.uid == userId`) can read or write any document.
2. **Master Gate & Immutability**: Every document under `users/{userId}/...` must carry `ownerId == request.auth.uid`, immutable `ownerId` and `createdAt` across updates, and server-verified timestamps (`request.time`).
3. **Strict Schema & Bounds**: Every create validates required + allowed keys (`hasAll` + `hasOnly`), every update validates `affectedKeys().hasOnly(...)` + full entity validator, every string enforces `.size()`, every array enforces `.size() <= 10`, and every single-document path ID matches `isValidId()`.
4. **PII Isolation**: Tenant phone numbers, emails, family reference contacts, and bank references live exclusively inside `users/{userId}/tenants` and `users/{userId}/payments`, strictly inaccessible to any non-owner.

## 2. The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/uid1/properties/prop-1`.
2. **Different Google user** (`attacker@gmail.com`, verified) attempting `get` or `list` on `/users/uid1/tenants`.
3. **Email spoofing** (`email == 'josegullqui27@gmail.com'`, `email_verified == false`) attempting read/write.
4. **Cross-UID write** (owner authenticated as `uid1` trying to write `/users/uid2/properties/prop-1`).
5. **Shadow field injection** on create (`{ ..., isAdmin: true }` on `/users/uid1/properties/prop-1`).
6. **OwnerId spoofing** on create (`ownerId: 'other-uid'` under `/users/uid1/units/unit-1`).
7. **Immutable field mutation** on update (changing `createdAt` or `ownerId` on `/users/uid1/payments/pay-1`).
8. **Client timestamp forgery** (`createdAt` or `updatedAt` != `request.time`).
9. **Resource poisoning / oversized string** (`notas` > 400 chars or `nombre` > 120 chars).
10. **Path ID poisoning** (`propertyId` with invalid chars or length > 128).
11. **Unbounded array attack** (`cargosExtra` array with 15 items > limit of 10).
12. **Invalid enum / negative amount poisoning** (`estado: 'Gratis'` or `totalACobrar: -500` on payment).
