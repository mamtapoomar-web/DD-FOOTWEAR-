# Security Specification — DIVYANSHU – DD FOOTWEAR WORLD

## 1. Data Invariants
1. **Strict Ownership**: A player document at `/players/{userId}` can only be read, created, updated, or deleted by the verified Google-authenticated user whose `request.auth.uid == userId`.
2. **Master Gate on Messages**: A chat message at `/players/{userId}/messages/{messageId}` requires the parent `/players/{userId}` document to exist and belong to `request.auth.uid`.
3. **No PII Storage**: Emails, phone numbers, and real addresses are never stored in `/players/{userId}` or `/players/{userId}/messages/{messageId}`.
4. **Immutable Identity & Timestamps**: `ownerId` and `createdAt` cannot change after creation; `createdAt` and `updatedAt` must match `request.time`.
5. **No Blanket Lists**: Listing `/players` is completely denied; listing `/players/{userId}/messages` strictly requires `resource.data.ownerId == request.auth.uid` and `userId == request.auth.uid`.
6. **Bounded Fields & Arrays**: Every string enforces a `.size()` limit, hex colors match `^#[0-9a-fA-F]{3,8}$`, `ownedShoeIds` is bounded to `1..20` entries, and `coins` is bounded to `0..10000000`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Cross-user Player Read**: User B calls `get /players/userA` → `PERMISSION_DENIED`.
2. **Unauthenticated Write**: Signed-out client calls `setDoc /players/userA` → `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Token with `email_verified: false` calls `setDoc /players/userA` → `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A calls `setDoc /players/userA` with `{ ownerId: "userB" }` → `PERMISSION_DENIED`.
5. **Shadow / Ghost Field**: User A writes `{ ..., isAdmin: true }` to `/players/userA` → `PERMISSION_DENIED`.
6. **ID Poisoning**: User A writes to `/players/userA/messages/${'a'.repeat(500)}` → `PERMISSION_DENIED`.
7. **Coin Overflow / Negative Coins**: User A updates `coins: 999999999` or `coins: -50` → `PERMISSION_DENIED`.
8. **Unbounded Shoe Array**: User A writes `ownedShoeIds` with 25 elements → `PERMISSION_DENIED`.
9. **Invalid Character Color / Style**: User A writes `character.outfitStyle: "hacked"` or `topColor: "not-a-hex"` → `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: User A updates `ownerId` or `createdAt` on `/players/userA` → `PERMISSION_DENIED`.
11. **Fake Client Timestamp**: User A writes `updatedAt: new Date('2099-01-01')` instead of `serverTimestamp()` → `PERMISSION_DENIED`.
12. **Blanket Collection Scrape**: User A calls `getDocs(collection(db, 'players'))` → `PERMISSION_DENIED`.
