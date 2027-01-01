# Bhatni Bazar — Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity & Role Integrity**: A user profile in `/users/{uid}` must have `uid == request.auth.uid`. Non-admin users can never set or modify `role` to `'admin'`, nor flip `isActive`.
2. **Admin Verification**: Admin privileges are verified solely via existence of `/admins/{request.auth.uid}` or the runtime admin email `newshuntexpress@gmail.com` with `request.auth.token.email_verified == true`.
3. **Shop Approval Gate**: Public customers (unauthenticated or signed-in non-owners) can read only shops where `approvalStatus == 'approved'`. Newly created shops by non-admins must start with `approvalStatus == 'pending'`, `isFeatured == false`, and `featuredOrder == 0`.
4. **Shop Ownership**: Shopkeepers can update only their own shop (`existing().ownerUid == request.auth.uid`), cannot edit a `'blocked'` shop, and cannot alter `approvalStatus`, `isFeatured`, `featuredOrder`, `ownerUid`, or `createdAt`.
5. **Product Parent Integrity**: A product in `/products/{productId}` cannot be created without an existing parent shop in `/shops/{shopId}` owned by `request.auth.uid`. Its `shopApprovalStatus` must match the parent shop's current `approvalStatus` at creation.
6. **Public Product Visibility**: Public list queries for products require `availability == true` AND `shopApprovalStatus == 'approved'`.
7. **PII Isolation**: `/users/{uid}` is strictly readable only by `uid` owner or admin. No blanket signed-in reads exist anywhere.
8. **Temporal & Structural Integrity**: All `createdAt` values on create and `updatedAt` values on create/update must equal `request.time`. All document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings and arrays have bounded sizes.

## 2. The "Dirty Dozen" Attack Payloads

1. **Self-Admin Profile Escalation (`users/{uid}` create)**: `{ "uid": "u1", "role": "admin", "isActive": true, ... }` -> DENIED (role must be `'shopkeeper'`).
2. **Role Mutation on Profile Update (`users/{uid}` update)**: `{ "role": "admin" }` -> DENIED (`affectedKeys().hasOnly(['fullName','phone','updatedAt'])`).
3. **Cross-User PII Read (`users/otherUid` get)**: Authenticated as `u1` reading `users/otherUid` -> DENIED.
4. **Self-Approval on Shop Create (`shops/s1` create)**: `{ "ownerUid": "u1", "approvalStatus": "approved", "isFeatured": true, ... }` -> DENIED.
5. **Shop Approval Bypass on Update (`shops/s1` update)**: Shopkeeper sends `{ "approvalStatus": "approved", "updatedAt": SERVER_TIME }` -> DENIED.
6. **Cross-Shop Modification (`shops/otherShop` update)**: Shopkeeper `u1` updates shop owned by `u2` -> DENIED.
7. **Shadow Ghost Field Injection (`shops/s1` create)**: Payload includes extra key `"verifiedBadge": true` -> DENIED (`hasOnly` check).
8. **Orphan Product Creation (`products/p1` create)**: `shopId: "nonexistent-shop"` -> DENIED (`exists` check on parent shop).
9. **Spoofed Product Parent (`products/p1` create)**: `u1` sets `shopId: "shopOwnedByU2"`, `ownerUid: "u1"` -> DENIED (`get` parent shop owner check).
10. **Admin Email Spoof (`admins` / `shops` update)**: Token has `email: "newshuntexpress@gmail.com"`, `email_verified: false` -> DENIED.
11. **ID Poisoning Attack (`shops/<1500-char-id>` create)**: Oversized or invalid characters in document ID -> DENIED (`isValidId`).
12. **Timestamp Forgery (`products/p1` create)**: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
