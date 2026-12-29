# Suncoast Vice — Security Rules Specification

## Data Invariants
1. **No PII stored in Firestore**: Neither `players/{userId}` nor `presence/{playerId}` stores email, phone, address, or tokens.
2. **Owner-Only Cloud Save**: A user can only read, create, update, or delete `/players/{userId}` when `request.auth.uid == userId` and `email_verified == true`.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` / `uid` and `createdAt` can never change after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Scoped Multiplayer Presence Queries**: `allow list` on `/presence` enforces `resource.data.room == 'suncoast-main' && resource.data.active == true` so unauthenticated or cross-room scraping is rejected at the rule layer.
5. **Bounded Coordinates & Arrays**: Coordinates are clamped to world bounds (`-350..350`), altitude to `-15..260`, arrays to fixed sizes (`ownedPaints <= 20`, `ownedOutfits <= 20`, `ownedWeapons <= 10`, `collectiblesFound <= 50`), and strings to strict lengths and regex IDs.

## Dirty Dozen Adversarial Payloads (all MUST fail with PERMISSION_DENIED)
1. **Unauthenticated read of `/players/uidA`**: Rejected (`request.auth != null`).
2. **Cross-user read of `/players/uidA` as `uidB`**: Rejected (`request.auth.uid == userId`).
3. **Spoofed `ownerId` on create (`/players/uidB` with `ownerId: "uidA"`)**: Rejected (`data.ownerId == request.auth.uid`).
4. **Shadow ghost field (`isAdmin: true`) on `/players/uidA`**: Rejected (`hasOnly([...])`).
5. **Unverified email write on `/players/uidA`**: Rejected (`email_verified == true`).
6. **Client-forged `createdAt` timestamp on create**: Rejected (`createdAt == request.time`).
7. **Mutating `ownerId` or `createdAt` on update**: Rejected (immutability + `affectedKeys().hasOnly(...)`).
8. **Oversized `ownedPaints` array (25 elements)**: Rejected (`size() <= 20`).
9. **Invalid `heroMode: "batman"`**: Rejected (enum allowlist).
10. **Presence spoofing (`/presence/uidA` written by `uidB`)**: Rejected (`request.auth.uid == playerId && data.uid == request.auth.uid`).
11. **Out-of-bounds world coordinate (`x: 999999`) or huge `displayName` (100 chars)**: Rejected (range + size check).
12. **Unscoped `list` query on `/presence` without `room == 'suncoast-main'` and `active == true`**: Rejected (`resource.data.room == 'suncoast-main' && resource.data.active == true`).
