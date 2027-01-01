/**
 * Firestore Security Rules Verification Spec (Dirty Dozen Cases)
 * Run with @firebase/rules-unit-testing against a local Firestore emulator when configured.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Self-admin profile escalation on create', path: 'users/shopkeeper1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Role mutation on profile update', path: 'users/shopkeeper1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user PII read', path: 'users/shopkeeper2', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Self-approval on shop create', path: 'shops/s1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Approval status bypass on shop update', path: 'shops/s1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Cross-shop modification', path: 'shops/s2', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Shadow field injection on shop create', path: 'shops/s1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Orphan product creation', path: 'products/p1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Spoofed parent shop on product create', path: 'products/p2', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unverified admin email spoof', path: 'shops/s1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized/invalid document ID poisoning', path: 'shops/' + 'a'.repeat(200), op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Forged client timestamp on product create', path: 'products/p3', op: 'create', expected: 'PERMISSION_DENIED' },
] as const;
