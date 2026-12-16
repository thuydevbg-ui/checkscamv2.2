# Security Specification — CheckSố Firestore Rules

## 1. Data Invariants
1. **No Unauthenticated Writes**: Every write (`create`, `update`, `delete`) requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`), except controlled read-only queries on public non-PII catalogs (`/phones`, `/reports`, `/stats`).
2. **PII Isolation**: `/unlistRequests` contains `contactName` and `contactEmail`; `/users/{userId}/...` contains personal history and blocked lists. Both are strictly readable only by the owner (`request.auth.uid`) or verified admin (`dinhvanthuyanlac@gmail.com`).
3. **Identity Integrity**: `authorId` / `ownerId` / `userId` on created documents must strictly match `request.auth.uid`, and cannot be altered on update.
4. **Master Gate**: Comments and votes under `/phones/{phoneId}` require the parent `/phones/{phoneId}` document to exist. Replies require both parent phone and parent comment to exist.
5. **Terminal State Locking**: Once an `/unlistRequests/{requestId}` reaches `approved` or `rejected`, non-admin users cannot modify it.
6. **Temporal Integrity**: `createdAt` / `updatedAt` timestamps must equal `request.time`, and `createdAt` is immutable on update.
7. **Strict Key & Size Checks**: Every document enforces `hasAll` + `hasOnly` on `create`, `affectedKeys().hasOnly(...)` on `update`, and bounded `.size()` on every string and array.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Report**: Authenticated user A submits `/reports/{id}` with `authorId: "user_B"`. -> **Expected: PERMISSION_DENIED**.
2. **Shadow Field Injection on Comment**: User submits `/phones/0912345678/comments/{id}` with valid fields plus `isAdminOverride: true` or `verified: true`. -> **Expected: PERMISSION_DENIED**.
3. **PII Leak on UnlistRequest**: User B tries `get(/unlistRequests/ticket_owned_by_A)` or `list(/unlistRequests)` without `ownerId == B`. -> **Expected: PERMISSION_DENIED**.
4. **Email Spoofing Admin Bypass**: Attacker authenticates with `email: "dinhvanthuyanlac@gmail.com"` and `email_verified: false` to update `/unlistRequests/{id}` status to `approved`. -> **Expected: PERMISSION_DENIED**.
5. **Resource Poisoning via Oversized ID**: User creates `/phones/<150-char-invalid-id>` or special characters like `0912$#@`. -> **Expected: PERMISSION_DENIED**.
6. **Unbounded Content Payload**: User creates a comment with `content` of 5,000 characters (> 300 maxLength). -> **Expected: PERMISSION_DENIED**.
7. **Terminal State Bypass on UnlistRequest**: Owner tries to update an `approved` `/unlistRequests/{id}` back to `pending`. -> **Expected: PERMISSION_DENIED**.
8. **Client-Side Timestamp Forgery**: User submits `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`. -> **Expected: PERMISSION_DENIED**.
9. **Orphaned Comment Write**: User creates a comment under `/phones/nonexistent_phone/comments/c1` without parent existing. -> **Expected: PERMISSION_DENIED**.
10. **Immutable Field Mutation**: User updates `/phones/{id}/comments/{cid}` attempting to change `authorId` or `createdAt`. -> **Expected: PERMISSION_DENIED**.
11. **Oversized Evidence Array**: User submits `/unlistRequests/{id}` with 10 items in `evidenceNames` (limit 3) or non-string first element. -> **Expected: PERMISSION_DENIED**.
12. **Privilege Escalation on Phone Verification**: Non-admin user updates `/phones/{id}` setting `status: "verified_safe"` or resetting `reports: 0`. -> **Expected: PERMISSION_DENIED**.
